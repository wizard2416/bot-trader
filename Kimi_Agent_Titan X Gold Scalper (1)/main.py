"""
⚡ Titan X - Gold Scalper
A Streamlit application for M1/M2 scalping analysis using Google Gemini AI
"""

import streamlit as st
import google.generativeai as genai
from PIL import Image
import io
import os
from dotenv import load_dotenv

# Load environment variables
load_dotenv()

# =============================================================================
# ANALYSIS PROMPT - M1/M2 SCALPING STRATEGY
# =============================================================================
ANALYSIS_PROMPT = """
Act as a Senior Scalper specializing in M1 High-Frequency Trading.

STRATEGY RULES (Strict Adherence):
1. **London Breakout:** Look for volatility expansion and heavy displacement.
2. **Smart Money Concepts (SMC):**
   - Prioritize **Liquidity Sweeps** (Stops taken out).
   - Look for **Fair Value Gaps (FVG)** created immediately after a sweep.
   - Look for **Order Blocks** at the origin of the move.

CONTEXT:
- The user is trading {asset} on the {timeframe} timeframe.
- If the image is unclear or shows no setup, say "NO TRADE".

OUTPUT FORMAT (Strict Adherence):
Respond in this EXACT structure:

📊 **Trend (Short Term):** [Bullish Momentum / Bearish Momentum / Chop]
👁️ **M1 Setup:** [e.g., Liquidity Sweep + FVG, London Breakout, Wick Rejection]
🎯 **Signal:** [SCALP BUY / SCALP SELL / NO TRADE]
🛑 **Tight Stop Loss:** [Specific Price Level - Tight, just beyond the sweep wick]
✅ **Quick Take Profit:** [Specific Price Level - Nearest opposing liquidity]
📝 **Reasoning:** [Very brief reason focused on momentum and SMC]

Disclaimer: High-risk scalping analysis. Not financial advice.
"""

# =============================================================================
# PAGE CONFIGURATION
# =============================================================================
st.set_page_config(
    page_title="Titan X - Scalping AI",
    page_icon="⚡",
    layout="centered",
    initial_sidebar_state="expanded"
)

# =============================================================================
# CUSTOM CSS STYLING
# =============================================================================
st.markdown("""
<style>
    .main-header {
        text-align: center;
        padding: 1rem 0;
        background: linear-gradient(90deg, #FFD700, #FFA500);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        font-size: 2.5rem;
        font-weight: bold;
    }
    .sub-header {
        text-align: center;
        color: #888;
        font-size: 1rem;
        margin-bottom: 2rem;
    }
    .result-box {
        background-color: #1e1e1e;
        border-radius: 10px;
        padding: 20px;
        border-left: 4px solid #FFD700;
    }
    .stButton>button {
        background: linear-gradient(90deg, #FFD700, #FFA500);
        color: black;
        font-weight: bold;
        border: none;
        padding: 0.75rem 2rem;
        border-radius: 8px;
    }
    .stButton>button:hover {
        background: linear-gradient(90deg, #FFA500, #FFD700);
    }
</style>
""", unsafe_allow_html=True)

# =============================================================================
# SIDEBAR - API CONFIGURATION
# =============================================================================
with st.sidebar:
    st.header("🔐 Configuration")
    st.markdown("---")
    
    # API Key Input
    api_key = st.text_input(
        "Gemini API Key",
        value=os.getenv("GEMINI_API_KEY", ""),
        type="password",
        help="Enter your Google Gemini API key. You can also set it in a .env file as GEMINI_API_KEY",
        placeholder="sk-..."
    )
    
    st.markdown("---")
    st.markdown("**💡 Tip:** Store your API key in a `.env` file:")
    st.code("GEMINI_API_KEY=your_api_key_here", language="bash")
    
    st.markdown("---")
    st.markdown("**📚 Strategy:**")
    st.markdown("- London Breakout")
    st.markdown("- Liquidity Sweeps")
    st.markdown("- Fair Value Gaps (FVG)")
    st.markdown("- Order Blocks")

# =============================================================================
# MAIN UI
# =============================================================================
st.markdown('<h1 class="main-header">⚡ Titan X - Scalping AI</h1>', unsafe_allow_html=True)
st.markdown('<p class="sub-header">M1/M2 High-Frequency Gold & Silver Analysis</p>', unsafe_allow_html=True)

st.markdown("---")

# =============================================================================
# INPUT SECTION
# =============================================================================
col1, col2 = st.columns(2)

with col1:
    st.subheader("📈 Asset Selection")
    asset = st.radio(
        "Choose Trading Pair:",
        options=["XAUUSD", "XAGUSD"],
        horizontal=True,
        help="XAUUSD = Gold | XAGUSD = Silver"
    )

with col2:
    st.subheader("⏱️ Timeframe")
    timeframe = st.radio(
        "Select Timeframe:",
        options=["M1", "M2"],
        horizontal=True,
        help="M1 = 1-Minute | M2 = 2-Minute"
    )

st.markdown("---")

# =============================================================================
# FILE UPLOADER
# =============================================================================
st.subheader("📤 Upload Chart Image")
uploaded_file = st.file_uploader(
    "Drop your chart screenshot here (PNG, JPG, JPEG)",
    type=["png", "jpg", "jpeg"],
    help="Upload a clear screenshot of your M1/M2 chart showing price action"
)

# Display uploaded image preview
if uploaded_file is not None:
    image = Image.open(uploaded_file)
    st.image(image, caption=f"📊 {asset} Chart Preview", use_column_width=True)

st.markdown("---")

# =============================================================================
# ANALYSIS FUNCTION
# =============================================================================
def analyze_chart(image, asset, timeframe, api_key):
    """
    Send the chart image to Gemini for M1/M2 scalping analysis.
    """
    # Configure Gemini
    genai.configure(api_key=api_key)
    
    # Use Gemini 1.5 Pro model
    model = genai.GenerativeModel('gemini-1.5-pro')
    
    # Format the prompt with asset and timeframe
    formatted_prompt = ANALYSIS_PROMPT.format(asset=asset, timeframe=timeframe)
    
    # Convert PIL Image to bytes
    img_byte_arr = io.BytesIO()
    image.save(img_byte_arr, format='PNG')
    img_byte_arr = img_byte_arr.getvalue()
    
    # Create the content parts
    contents = [
        formatted_prompt,
        {"mime_type": "image/png", "data": img_byte_arr}
    ]
    
    # Generate response
    response = model.generate_content(contents)
    
    return response.text

# =============================================================================
# ANALYZE BUTTON
# =============================================================================
if uploaded_file is not None:
    if st.button("🚀 Analyze Chart", use_container_width=True):
        # Validate API key
        if not api_key:
            st.error("⚠️ Please enter your Gemini API Key in the sidebar or .env file")
        else:
            # Show spinner during analysis
            with st.spinner("🔍 Reading Market Structure..."):
                try:
                    # Perform analysis
                    result = analyze_chart(image, asset, timeframe, api_key)
                    
                    # Display results
                    st.markdown("---")
                    st.subheader("📋 Analysis Result")
                    
                    # Create a styled result box
                    st.markdown(f"""
                    <div class="result-box">
                        {result}
                    </div>
                    """, unsafe_allow_html=True)
                    
                    # Also display as plain markdown for copy-paste
                    st.markdown("---")
                    with st.expander("📄 Copy Analysis Text"):
                        st.markdown(result)
                        
                except Exception as e:
                    st.error(f"❌ Analysis failed: {str(e)}")
                    st.info("💡 Make sure your API key is valid and the image is clear.")
else:
    st.info("👆 Upload a chart image to begin analysis")

# =============================================================================
# FOOTER
# =============================================================================
st.markdown("---")
st.markdown("""
<div style="text-align: center; color: #666; font-size: 0.8rem;">
    <p>⚡ Titan X - Scalping AI | Powered by Google Gemini 1.5 Pro</p>
    <p><strong>Disclaimer:</strong> This tool is for educational purposes only. 
    Trading involves substantial risk. Not financial advice.</p>
</div>
""", unsafe_allow_html=True)
