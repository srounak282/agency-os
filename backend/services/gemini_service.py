
import os
import time
import logging

from dotenv import load_dotenv
from google import genai

load_dotenv()

logger = logging.getLogger(__name__)

API_KEY = os.getenv("GEMINI_API_KEY")

if not API_KEY:
    raise RuntimeError(
        "GEMINI_API_KEY is missing from the backend .env file"
    )

# Primary model
MODEL_NAME = os.getenv(
    "GEMINI_MODEL",
    "gemini-3.8-flash"
)

# Additional fallback models
FALLBACK_MODELS = [
    "gemini-3.5-flash-lite",
    "gemini-3.1-flash-lite",
]

client = genai.Client(api_key=API_KEY)

RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}

MAX_ATTEMPTS = 2


def generate_with_retry(model: str, prompt: str) -> str:
    """Generate content with limited retries."""

    last_error = None

    for attempt in range(MAX_ATTEMPTS):
        try:
            logger.info(
                "Calling Gemini model %s (attempt %s)",
                model,
                attempt + 1
            )

            response = client.models.generate_content(
                model=model,
                contents=prompt
            )

            if not response.text:
                raise RuntimeError(
                    f"Gemini model {model} returned an empty response."
                )

            return response.text.strip()

        except Exception as error:
            last_error = error
            status_code = getattr(error, "code", None)

            if status_code not in RETRYABLE_STATUS_CODES:
                raise

            logger.warning(
                "Model %s failed on attempt %s: %s",
                model,
                attempt + 1,
                error
            )

            if attempt < MAX_ATTEMPTS - 1:
                time.sleep(2 ** (attempt + 1))

    raise last_error


def generate_social_content(
    topic: str,
    platform: str,
    content_type: str,
    tone: str,
    target_audience: str
) -> str:

    prompt = f"""
You are an expert social media marketing strategist
working for a professional digital marketing agency.

Create original social media content using these details:

Topic: {topic}
Platform: {platform}
Content type: {content_type}
Tone: {tone}
Target audience: {target_audience}

Return your response using exactly these sections:

CAPTION:
Write an engaging, platform-appropriate caption.

HASHTAGS:
Provide 8-12 relevant hashtags.

CONTENT IDEA:
Suggest one creative idea to improve engagement.

CALL TO ACTION:
Provide one suitable call to action.

RULES:
- Write original content.
- Match the selected platform.
- Avoid irrelevant hashtags.
- Do not invent statistics or customer testimonials.
- Make the content useful and engaging.
"""

    models_to_try = [MODEL_NAME] + [
        model for model in FALLBACK_MODELS
        if model != MODEL_NAME
    ]

    errors = []

    for model in models_to_try:
        try:
            logger.info("Trying Gemini model: %s", model)

            generated_text = generate_with_retry(
                model,
                prompt
            )

            logger.info(
                "Content generated successfully using %s",
                model
            )

            return generated_text

        except Exception as error:
            status_code = getattr(error, "code", None)

            errors.append(f"{model}: {error}")

            if status_code not in RETRYABLE_STATUS_CODES:
                logger.exception(
                    "Non-retryable Gemini error from %s",
                    model
                )
                raise RuntimeError(
                    f"Gemini rejected the request using {model}: {error}"
                ) from error

            logger.warning(
                "Model %s unavailable. Trying next fallback.",
                model
            )

    logger.error(
        "All Gemini models failed: %s",
        " | ".join(errors)
    )

    raise RuntimeError(
        "All configured Gemini models are temporarily unavailable. "
        "Please try again shortly. Check the backend terminal for details."
    )
