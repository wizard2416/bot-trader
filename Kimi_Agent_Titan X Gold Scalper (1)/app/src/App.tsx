import { useState, useRef, useCallback, useEffect } from 'react';
import { 
  Upload, 
  Zap, 
  TrendingUp, 
  TrendingDown, 
  Clock, 
  Target, 
  Shield, 
  AlertTriangle,
  BarChart3,
  Sparkles,
  Image as ImageIcon,
  X,
  Server,
  CheckCircle,
  XCircle,
  ExternalLink,
  Rocket
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import './App.css';

interface AnalysisResult {
  trend: string;
  setup: string;
  signal: string;
  stopLoss: string;
  takeProfit: string;
  reasoning: string;
  rawResponse: string;
}

type ServerStatus = 'unknown' | 'checking' | 'online' | 'offline';

// Pre-configured backend URLs
const BACKEND_OPTIONS = [
  { label: 'Local (localhost:5000)', value: 'http://localhost:5000' },
  { label: 'Render (deploy yours)', value: 'https://titan-x-backend.onrender.com' },
  { label: 'Railway (deploy yours)', value: 'https://titan-x-backend.up.railway.app' },
  { label: 'Custom', value: 'custom' },
];

function App() {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [asset, setAsset] = useState<'XAUUSD' | 'XAGUSD'>('XAUUSD');
  const [timeframe, setTimeframe] = useState<'M1' | 'M2'>('M1');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [backendUrl, setBackendUrl] = useState('http://localhost:5000');
  const [customUrl, setCustomUrl] = useState('');
  const [serverStatus, setServerStatus] = useState<ServerStatus>('unknown');
  const [selectedBackend, setSelectedBackend] = useState('http://localhost:5000');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Update backend URL when selection changes
  useEffect(() => {
    if (selectedBackend === 'custom') {
      setBackendUrl(customUrl);
    } else {
      setBackendUrl(selectedBackend);
    }
  }, [selectedBackend, customUrl]);

  const handleImageUpload = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('Image too large. Max size is 10MB.');
        return;
      }
      setImageFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setSelectedImage(e.target?.result as string);
      };
      reader.readAsDataURL(file);
      toast.success('Chart image uploaded successfully!');
    }
  }, []);

  const clearImage = useCallback(() => {
    setSelectedImage(null);
    setImageFile(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const testServerConnection = async () => {
    if (!backendUrl) {
      toast.error('Please enter a backend URL');
      return;
    }

    setServerStatus('checking');
    
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch(`${backendUrl}/health`, {
        method: 'GET',
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        setServerStatus('online');
        toast.success(`✅ Backend connected: ${data.service || 'Titan X API'}`);
      } else {
        setServerStatus('offline');
        toast.error('❌ Backend returned an error');
      }
    } catch (error) {
      setServerStatus('offline');
      if (error instanceof Error && error.name === 'AbortError') {
        toast.error('❌ Connection timed out. Is the backend running?');
      } else {
        toast.error('❌ Cannot connect to backend. Check the URL and try again.');
      }
    }
  };

  const analyzeChart = useCallback(async () => {
    if (!imageFile) {
      toast.error('Please upload a chart image first');
      return;
    }

    if (!backendUrl) {
      toast.error('Please configure the backend URL');
      return;
    }

    setIsAnalyzing(true);
    setResult(null);

    try {
      // Convert image to base64
      const base64Image = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
          const result = e.target?.result as string;
          resolve(result.split(',')[1]);
        };
        reader.readAsDataURL(imageFile);
      });

      // Call backend API
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 60000);

      const response = await fetch(`${backendUrl}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          image: base64Image,
          mimeType: imageFile.type,
          asset: asset,
          timeframe: timeframe,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.message || `Server error: ${response.status}`);
      }

      const data = await response.json();
      
      if (!data.success) {
        throw new Error(data.error || 'Analysis failed');
      }

      const analysisText = data.analysis || '';

      if (!analysisText) {
        throw new Error('No analysis received from the server');
      }

      // Parse the analysis result
      const parsedResult = parseAnalysisResult(analysisText);
      setResult(parsedResult);
      toast.success('Analysis complete! 🎯');
    } catch (error) {
      console.error('Analysis error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Analysis failed';
      
      if (error instanceof Error && error.name === 'AbortError') {
        toast.error('Analysis timed out. The image might be too large or the server is busy.');
      } else if (errorMessage.includes('Failed to fetch')) {
        toast.error('Cannot connect to backend. Make sure the server is running.');
        setServerStatus('offline');
      } else {
        toast.error(errorMessage);
      }
    } finally {
      setIsAnalyzing(false);
    }
  }, [imageFile, asset, timeframe, backendUrl]);

  const parseAnalysisResult = (text: string): AnalysisResult => {
    const result: AnalysisResult = {
      trend: '',
      setup: '',
      signal: 'NO TRADE',
      stopLoss: '',
      takeProfit: '',
      reasoning: '',
      rawResponse: text,
    };

    const trendMatch = text.match(/📊\s*\*\*Trend \(Short Term\):\*\*\s*(.+)/i);
    if (trendMatch) result.trend = trendMatch[1].trim();

    const setupMatch = text.match(/👁️\s*\*\*M1 Setup:\*\*\s*(.+)/i);
    if (setupMatch) result.setup = setupMatch[1].trim();

    const signalMatch = text.match(/🎯\s*\*\*Signal:\*\*\s*(.+)/i);
    if (signalMatch) result.signal = signalMatch[1].trim();

    const stopLossMatch = text.match(/🛑\s*\*\*Tight Stop Loss:\*\*\s*(.+)/i);
    if (stopLossMatch) result.stopLoss = stopLossMatch[1].trim();

    const takeProfitMatch = text.match(/✅\s*\*\*Quick Take Profit:\*\*\s*(.+)/i);
    if (takeProfitMatch) result.takeProfit = takeProfitMatch[1].trim();

    const reasoningMatch = text.match(/📝\s*\*\*Reasoning:\*\*\s*(.+)/i);
    if (reasoningMatch) result.reasoning = reasoningMatch[1].trim();

    return result;
  };

  const getSignalColor = (signal: string) => {
    if (signal.includes('BUY')) return 'text-green-400 bg-green-400/10 border-green-400/30';
    if (signal.includes('SELL')) return 'text-red-400 bg-red-400/10 border-red-400/30';
    return 'text-yellow-400 bg-yellow-400/10 border-yellow-400/30';
  };

  const getTrendIcon = (trend: string) => {
    if (trend.toLowerCase().includes('bullish')) return <TrendingUp className="w-5 h-5 text-green-400" />;
    if (trend.toLowerCase().includes('bearish')) return <TrendingDown className="w-5 h-5 text-red-400" />;
    return <BarChart3 className="w-5 h-5 text-yellow-400" />;
  };

  const getStatusIcon = () => {
    switch (serverStatus) {
      case 'online':
        return <CheckCircle className="w-5 h-5 text-green-400" />;
      case 'offline':
        return <XCircle className="w-5 h-5 text-red-400" />;
      case 'checking':
        return <div className="w-5 h-5 border-2 border-yellow-400 border-t-transparent rounded-full spinner" />;
      default:
        return <Server className="w-5 h-5 text-gray-400" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-white">
      {/* Header */}
      <header className="border-b border-yellow-500/20 bg-[#0a0a0a]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center">
                <Zap className="w-6 h-6 text-black" />
              </div>
              <div>
                <h1 className="text-2xl font-bold gold-gradient">Titan X</h1>
                <p className="text-xs text-gray-400">Gold Scalper AI</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
              </span>
              <span className="text-sm text-gray-400">Gemini 1.5 Pro</span>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {/* Hero Section */}
        <div className="text-center mb-10">
          <h2 className="text-4xl md:text-5xl font-bold mb-4">
            <span className="gold-gradient">M1/M2 Scalping Analysis</span>
          </h2>
          <p className="text-gray-400 text-lg max-w-2xl mx-auto">
            Upload your chart and let AI analyze Smart Money Concepts, 
            Liquidity Sweeps, and Fair Value Gaps in seconds.
          </p>
        </div>

        {/* Backend Configuration */}
        <Card className="bg-[#111] border-yellow-500/20 mb-6">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Server className="w-5 h-5 text-yellow-400" />
              Backend Server Configuration
            </CardTitle>
          </CardHeader>
          <CardContent>
            {/* Backend Selection */}
            <div className="mb-4">
              <Label className="text-sm text-gray-400 mb-2 block">Select Backend</Label>
              <select
                value={selectedBackend}
                onChange={(e) => setSelectedBackend(e.target.value)}
                className="w-full bg-[#1a1a1a] border border-yellow-500/30 rounded-lg px-3 py-2 text-white"
              >
                {BACKEND_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Custom URL Input */}
            {selectedBackend === 'custom' && (
              <div className="mb-4">
                <Label className="text-sm text-gray-400 mb-2 block">Custom Backend URL</Label>
                <Input
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://your-backend.com"
                  className="bg-[#1a1a1a] border-yellow-500/30 text-white"
                />
              </div>
            )}

            {/* Connection Test */}
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2 px-3 py-2 bg-[#1a1a1a] rounded-lg border border-yellow-500/20">
                  {getStatusIcon()}
                  <span className="text-sm text-gray-300 truncate">{backendUrl}</span>
                </div>
              </div>
              <Button
                onClick={testServerConnection}
                disabled={serverStatus === 'checking'}
                variant="outline"
                className="border-yellow-500/30 text-yellow-400 hover:bg-yellow-500/10"
              >
                {serverStatus === 'checking' ? 'Testing...' : 'Test Connection'}
              </Button>
            </div>

            {/* Deploy Options */}
            <div className="mt-4 p-4 bg-[#0a0a0a] rounded-lg">
              <p className="text-sm text-gray-400 mb-3">Don't have a backend? Deploy one for free:</p>
              <div className="flex flex-wrap gap-3">
                <a
                  href="https://render.com/deploy?repo=https://github.com/yourusername/titan-x-backend"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] hover:bg-[#252525] border border-gray-700 rounded-lg text-sm transition-colors"
                >
                  <Rocket className="w-4 h-4 text-green-400" />
                  Deploy to Render
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="https://railway.app/new/template"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#1a1a1a] hover:bg-[#252525] border border-gray-700 rounded-lg text-sm transition-colors"
                >
                  <Rocket className="w-4 h-4 text-purple-400" />
                  Deploy to Railway
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* Left Panel - Controls */}
          <div className="space-y-6">
            {/* Asset Selection */}
            <Card className="bg-[#111] border-yellow-500/20">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-yellow-400" />
                  Select Asset
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={asset}
                  onValueChange={(v) => setAsset(v as 'XAUUSD' | 'XAGUSD')}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="XAUUSD" id="xauusd" className="border-yellow-500 text-yellow-500" />
                    <Label htmlFor="xauusd" className="cursor-pointer">
                      <div className="flex items-center gap-2">
                        <span className="text-yellow-400 font-bold">XAUUSD</span>
                        <span className="text-gray-500 text-sm">Gold</span>
                      </div>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="XAGUSD" id="xagusd" className="border-yellow-500 text-yellow-500" />
                    <Label htmlFor="xagusd" className="cursor-pointer">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-300 font-bold">XAGUSD</span>
                        <span className="text-gray-500 text-sm">Silver</span>
                      </div>
                    </Label>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>

            {/* Timeframe Selection */}
            <Card className="bg-[#111] border-yellow-500/20">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Clock className="w-5 h-5 text-yellow-400" />
                  Timeframe
                </CardTitle>
              </CardHeader>
              <CardContent>
                <RadioGroup
                  value={timeframe}
                  onValueChange={(v) => setTimeframe(v as 'M1' | 'M2')}
                  className="flex gap-4"
                >
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="M1" id="m1" className="border-yellow-500 text-yellow-500" />
                    <Label htmlFor="m1" className="cursor-pointer">
                      <span className="font-bold">M1</span>
                      <span className="text-gray-500 text-sm ml-2">1-Minute</span>
                    </Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <RadioGroupItem value="M2" id="m2" className="border-yellow-500 text-yellow-500" />
                    <Label htmlFor="m2" className="cursor-pointer">
                      <span className="font-bold">M2</span>
                      <span className="text-gray-500 text-sm ml-2">2-Minute</span>
                    </Label>
                  </div>
                </RadioGroup>
              </CardContent>
            </Card>

            {/* Image Upload */}
            <Card className="bg-[#111] border-yellow-500/20">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Upload className="w-5 h-5 text-yellow-400" />
                  Upload Chart
                </CardTitle>
              </CardHeader>
              <CardContent>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                
                {!selectedImage ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className="border-2 border-dashed border-yellow-500/30 rounded-xl p-8 text-center cursor-pointer
                             hover:border-yellow-500/60 hover:bg-yellow-500/5 transition-all duration-300
                             animated-border"
                  >
                    <ImageIcon className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
                    <p className="text-gray-300 font-medium">Click to upload chart image</p>
                    <p className="text-gray-500 text-sm mt-2">PNG, JPG up to 10MB</p>
                  </div>
                ) : (
                  <div className="relative">
                    <img
                      src={selectedImage}
                      alt="Chart preview"
                      className="w-full rounded-lg border border-yellow-500/20"
                    />
                    <button
                      onClick={clearImage}
                      className="absolute top-2 right-2 w-8 h-8 bg-red-500/80 hover:bg-red-500 rounded-full
                               flex items-center justify-center transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Analyze Button */}
            <Button
              onClick={analyzeChart}
              disabled={!selectedImage || isAnalyzing || serverStatus === 'checking'}
              className="w-full h-14 text-lg font-bold bg-gradient-to-r from-yellow-400 to-orange-500 
                       text-black hover:from-yellow-300 hover:to-orange-400 disabled:opacity-50
                       disabled:cursor-not-allowed transition-all duration-300 gold-glow"
            >
              {isAnalyzing ? (
                <>
                  <div className="w-5 h-5 border-2 border-black/30 border-t-black rounded-full spinner mr-2" />
                  Reading Market Structure...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5 mr-2" />
                  Analyze Chart
                </>
              )}
            </Button>
          </div>

          {/* Right Panel - Results */}
          <div className="space-y-6">
            <Card className="bg-[#111] border-yellow-500/20 min-h-[600px]">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="w-5 h-5 text-yellow-400" />
                  Analysis Result
                </CardTitle>
              </CardHeader>
              <CardContent>
                {!result && !isAnalyzing && (
                  <div className="flex flex-col items-center justify-center h-96 text-gray-500">
                    <BarChart3 className="w-16 h-16 mb-4 opacity-30" />
                    <p>Upload a chart and click Analyze</p>
                    <p className="text-sm mt-2">Results will appear here</p>
                  </div>
                )}

                {isAnalyzing && (
                  <div className="flex flex-col items-center justify-center h-96">
                    <div className="w-16 h-16 border-4 border-yellow-500/20 border-t-yellow-400 rounded-full spinner mb-4" />
                    <p className="text-yellow-400 font-medium">Analyzing market structure...</p>
                    <p className="text-gray-500 text-sm mt-2">Detecting liquidity sweeps and FVGs</p>
                  </div>
                )}

                {result && !isAnalyzing && (
                  <div className="space-y-4">
                    {/* Signal Badge */}
                    <div className={`p-4 rounded-xl border-2 text-center ${getSignalColor(result.signal)}`}>
                      <p className="text-sm opacity-80 mb-1">SIGNAL</p>
                      <p className="text-2xl font-bold">{result.signal}</p>
                    </div>

                    <Separator className="bg-yellow-500/20" />

                    {/* Trend */}
                    {result.trend && (
                      <div className="flex items-center gap-3 p-3 bg-[#1a1a1a] rounded-lg">
                        {getTrendIcon(result.trend)}
                        <div>
                          <p className="text-xs text-gray-500">Trend (Short Term)</p>
                          <p className="font-medium">{result.trend}</p>
                        </div>
                      </div>
                    )}

                    {/* Setup */}
                    {result.setup && (
                      <div className="flex items-center gap-3 p-3 bg-[#1a1a1a] rounded-lg">
                        <Sparkles className="w-5 h-5 text-yellow-400" />
                        <div>
                          <p className="text-xs text-gray-500">M1 Setup</p>
                          <p className="font-medium">{result.setup}</p>
                        </div>
                      </div>
                    )}

                    {/* Stop Loss & Take Profit */}
                    <div className="grid grid-cols-2 gap-3">
                      {result.stopLoss && (
                        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                          <div className="flex items-center gap-2 mb-1">
                            <Shield className="w-4 h-4 text-red-400" />
                            <p className="text-xs text-red-400">Stop Loss</p>
                          </div>
                          <p className="font-bold text-red-400">{result.stopLoss}</p>
                        </div>
                      )}
                      {result.takeProfit && (
                        <div className="p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                          <div className="flex items-center gap-2 mb-1">
                            <Target className="w-4 h-4 text-green-400" />
                            <p className="text-xs text-green-400">Take Profit</p>
                          </div>
                          <p className="font-bold text-green-400">{result.takeProfit}</p>
                        </div>
                      )}
                    </div>

                    {/* Reasoning */}
                    {result.reasoning && (
                      <div className="p-3 bg-[#1a1a1a] rounded-lg">
                        <p className="text-xs text-gray-500 mb-1">Reasoning</p>
                        <p className="text-sm text-gray-300">{result.reasoning}</p>
                      </div>
                    )}

                    {/* Raw Response Toggle */}
                    <details className="mt-4">
                      <summary className="cursor-pointer text-sm text-gray-500 hover:text-yellow-400 transition-colors">
                        View Full Analysis
                      </summary>
                      <pre className="mt-2 p-3 bg-[#0a0a0a] rounded-lg text-xs text-gray-400 overflow-auto max-h-48">
                        {result.rawResponse}
                      </pre>
                    </details>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Setup Instructions */}
        <Card className="bg-[#111] border-yellow-500/20 mt-8">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Server className="w-5 h-5 text-yellow-400" />
              Quick Start Guide
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 text-sm text-gray-400">
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <h4 className="font-bold text-white mb-2">Option 1: Run Locally</h4>
                  <ol className="list-decimal list-inside space-y-1 ml-2">
                    <li>Download the backend folder below</li>
                    <li>Run: <code className="bg-[#1a1a1a] px-2 py-0.5 rounded">pip install -r requirements.txt</code></li>
                    <li>Start: <code className="bg-[#1a1a1a] px-2 py-0.5 rounded">python app.py</code></li>
                    <li>Select "Local" in the dropdown above</li>
                    <li>Click "Test Connection"</li>
                  </ol>
                </div>
                <div>
                  <h4 className="font-bold text-white mb-2">Option 2: Deploy Online (Free)</h4>
                  <ol className="list-decimal list-inside space-y-1 ml-2">
                    <li>Click "Deploy to Render" or "Deploy to Railway"</li>
                    <li>Connect your GitHub account</li>
                    <li>The backend deploys automatically</li>
                    <li>Copy the deployed URL</li>
                    <li>Select "Custom" and paste the URL</li>
                  </ol>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Strategy Info */}
        <div className="mt-12">
          <h3 className="text-xl font-bold mb-6 flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-400" />
            Strategy Overview
          </h3>
          <div className="grid md:grid-cols-3 gap-4">
            <Card className="bg-[#111] border-yellow-500/10">
              <CardContent className="p-5">
                <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center mb-3">
                  <TrendingUp className="w-5 h-5 text-yellow-400" />
                </div>
                <h4 className="font-bold mb-2">London Breakout</h4>
                <p className="text-sm text-gray-400">
                  Identifies volatility expansion and heavy displacement during London session opens.
                </p>
              </CardContent>
            </Card>
            <Card className="bg-[#111] border-yellow-500/10">
              <CardContent className="p-5">
                <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center mb-3">
                  <Target className="w-5 h-5 text-yellow-400" />
                </div>
                <h4 className="font-bold mb-2">Liquidity Sweeps</h4>
                <p className="text-sm text-gray-400">
                  Detects when stop losses are taken out, creating optimal entry opportunities.
                </p>
              </CardContent>
            </Card>
            <Card className="bg-[#111] border-yellow-500/10">
              <CardContent className="p-5">
                <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center mb-3">
                  <BarChart3 className="w-5 h-5 text-yellow-400" />
                </div>
                <h4 className="font-bold mb-2">Fair Value Gaps</h4>
                <p className="text-sm text-gray-400">
                  Locates FVGs and Order Blocks created after liquidity sweeps for precise entries.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Disclaimer */}
        <div className="mt-12 p-4 bg-yellow-500/5 border border-yellow-500/20 rounded-xl">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-yellow-400 mb-1">Risk Disclaimer</p>
              <p className="text-sm text-gray-400">
                This tool is for educational purposes only. Trading involves substantial risk of loss. 
                Past performance does not guarantee future results. Always use proper risk management 
                and never risk more than you can afford to lose. Not financial advice.
              </p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-yellow-500/10 mt-12 py-6">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500 text-sm">
          <p>⚡ Titan X - Scalping AI | Powered by Google Gemini 1.5 Pro</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
