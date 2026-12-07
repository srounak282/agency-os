
import { useRef, useState } from "react";
import type { CSSProperties } from "react";

import {
  Sparkles,
  Camera,
  Users,
  BriefcaseBusiness,
  Clapperboard,
  Loader2,
  CheckCircle,
  AlertCircle,
  Copy,
  FileText,
  Send,
  Image as ImageIcon,
} from "lucide-react";

import {
  generateAndSaveContent,
  type ContentPost,
  type GenerateContentRequest,
} from "./services/content";

const API_BASE_URL = "http://127.0.0.1:8000";

interface ContentStudioPageProps {
  token: string;
}

interface InstagramPublishResponse {
  status: string;
  message: string;
  instagram_username?: string;
  instagram_media_id?: string;
}

const platforms = [
  { name: "Instagram", icon: Camera },
  { name: "Facebook", icon: Users },
  { name: "LinkedIn", icon: BriefcaseBusiness },
  { name: "YouTube", icon: Clapperboard },
];

const contentTypes = ["post", "reel", "story", "carousel", "video"];

const tones = [
  "Professional",
  "Casual",
  "Friendly",
  "Funny",
  "Inspirational",
];

const audiences = [
  "General audience",
  "Students",
  "Young professionals",
  "Business owners",
  "Entrepreneurs",
  "Fitness enthusiasts",
];

export default function ContentStudioPage({
  token,
}: ContentStudioPageProps) {
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("Instagram");
  const [contentType, setContentType] = useState("post");
  const [tone, setTone] = useState("Professional");
  const [targetAudience, setTargetAudience] =
    useState("General audience");

  const [generatedPost, setGeneratedPost] =
    useState<ContentPost | null>(null);

  const [imageUrl, setImageUrl] = useState("");
  const [imagePreview, setImagePreview] = useState("");
  const [selectedImageName, setSelectedImageName] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const [publishCaption, setPublishCaption] = useState("");

  const [loading, setLoading] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [error, setError] = useState("");
  const [publishError, setPublishError] = useState("");
  const [publishSuccess, setPublishSuccess] = useState("");

  const [copied, setCopied] = useState(false);

  async function handleGenerate() {
    if (!topic.trim()) {
      setError("Please enter a topic before generating content.");
      return;
    }

    setLoading(true);
    setError("");
    setPublishError("");
    setPublishSuccess("");
    setGeneratedPost(null);
    setPublishCaption("");
    setCopied(false);

    const requestData: GenerateContentRequest = {
      topic: topic.trim(),
      platform,
      content_type:
        contentType as GenerateContentRequest["content_type"],
      tone,
      target_audience: targetAudience,
    };

    try {
      const result = await generateAndSaveContent(
        token,
        requestData
      );

      setGeneratedPost(result);
      setPublishCaption(result.caption || "");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong while generating content."
      );
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!publishCaption.trim()) return;

    try {
      await navigator.clipboard.writeText(publishCaption);
      setCopied(true);
    } catch {
      setError(
        "Unable to copy content. Please select and copy it manually."
      );
    }
  }

  async function handleImageSelection(file?: File) {
    if (!file) return;

    setPublishError("");
    setPublishSuccess("");
    setImageUrl("");
    setSelectedImageName(file.name);

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setPublishError("Choose a JPG, PNG, or WEBP image.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setPublishError("Image must be 10 MB or smaller.");
      return;
    }

    const previewUrl = URL.createObjectURL(file);
    setImagePreview(previewUrl);
    setUploadingImage(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch(
        `${API_BASE_URL}/api/instagram/upload-image`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: formData,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const detail =
          typeof result.detail === "string"
            ? result.detail
            : "Image upload failed. Check the backend configuration.";
        throw new Error(detail);
      }

      setImageUrl(result.image_url);
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? err.message
          : "Unable to upload this image."
      );
    } finally {
      setUploadingImage(false);
    }
  }

  async function handlePublishToInstagram() {
    if (!imageUrl.trim()) {
      setPublishError("Please enter an image URL.");
      return;
    }

    if (!publishCaption.trim()) {
      setPublishError("Please enter an Instagram caption.");
      return;
    }

    try {
      new URL(imageUrl.trim());
    } catch {
      setPublishError("Please enter a valid image URL.");
      return;
    }

    if (platform !== "Instagram") {
      setPublishError(
        "Select Instagram as your platform before publishing."
      );
      return;
    }

    setPublishing(true);
    setPublishError("");
    setPublishSuccess("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/instagram/publish-image`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            image_url: imageUrl.trim(),
            caption: publishCaption.trim(),
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        const detail =
          typeof result.detail === "string"
            ? result.detail
            : result.detail?.message ||
              result.detail?.error?.message ||
              "Instagram publishing failed.";

        throw new Error(detail);
      }

      const publishResult =
        result as InstagramPublishResponse;

      setPublishSuccess(
        `${publishResult.message} Instagram account: @${publishResult.instagram_username || "agencyos.digital"}`
      );
    } catch (err) {
      setPublishError(
        err instanceof Error
          ? err.message
          : "Unable to publish to Instagram."
      );
    } finally {
      setPublishing(false);
    }
  }

  const inputStyle: CSSProperties = {
    width: "100%",
    padding: "12px 14px",
    background: "#0B1424",
    border: "1px solid #29364B",
    borderRadius: "9px",
    color: "#F1F5F9",
    fontSize: "14px",
    outline: "none",
    boxSizing: "border-box",
  };

  const labelStyle: CSSProperties = {
    display: "block",
    color: "#CBD5E1",
    fontSize: "13px",
    fontWeight: 600,
    marginBottom: "9px",
  };

  return (
    <div style={{ color: "#F1F5F9", maxWidth: "1200px" }}>
      <div style={{ marginBottom: "28px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            marginBottom: "8px",
          }}
        >
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "12px",
              background: "rgba(112,68,216,0.18)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={21} color="#A78BFA" />
          </div>

          <h1
            style={{
              fontSize: "25px",
              margin: 0,
              fontWeight: 700,
            }}
          >
            AI Content Studio
          </h1>
        </div>

        <p style={{ color: "#94A3B8", fontSize: "14px", margin: 0 }}>
          Create AI-powered content and publish image posts directly to Instagram.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns:
            "repeat(auto-fit, minmax(min(100%, 320px), 1fr))",
          gap: "22px",
          alignItems: "start",
        }}
      >
        <section
          style={{
            background: "#151F32",
            border: "1px solid #26344A",
            borderRadius: "14px",
            padding: "24px",
          }}
        >
          <h2 style={{ fontSize: "17px", margin: "0 0 22px" }}>
            Content Configuration
          </h2>

          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>
              What should the AI write about?
            </label>

            <textarea
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              placeholder="Example: 5 benefits of AI in digital marketing..."
              rows={4}
              style={{
                ...inputStyle,
                resize: "vertical",
                fontFamily: "inherit",
              }}
            />
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>
              Select social media platform
            </label>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
                gap: "10px",
              }}
            >
              {platforms.map((item) => {
                const Icon = item.icon;
                const selected = platform === item.name;

                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setPlatform(item.name)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "9px",
                      padding: "12px",
                      borderRadius: "9px",
                      border: selected
                        ? "1px solid #8B5CF6"
                        : "1px solid #29364B",
                      background: selected
                        ? "rgba(112,68,216,0.18)"
                        : "#0B1424",
                      color: selected ? "#C4B5FD" : "#CBD5E1",
                      cursor: "pointer",
                      fontSize: "13px",
                    }}
                  >
                    <Icon size={17} />
                    {item.name}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>Content type</label>

            <select
              value={contentType}
              onChange={(event) => setContentType(event.target.value)}
              style={inputStyle}
            >
              {contentTypes.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "20px" }}>
            <label style={labelStyle}>Writing tone</label>

            <select
              value={tone}
              onChange={(event) => setTone(event.target.value)}
              style={inputStyle}
            >
              {tones.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: "24px" }}>
            <label style={labelStyle}>Target audience</label>

            <select
              value={targetAudience}
              onChange={(event) => setTargetAudience(event.target.value)}
              style={inputStyle}
            >
              {audiences.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          {error && (
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "9px",
                padding: "12px",
                borderRadius: "9px",
                background: "rgba(239,68,68,0.10)",
                color: "#FCA5A5",
                fontSize: "13px",
                marginBottom: "16px",
              }}
            >
              <AlertCircle size={17} />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleGenerate}
            disabled={loading || publishing}
            style={{
              width: "100%",
              padding: "14px",
              border: "none",
              borderRadius: "9px",
              background: loading ? "#514078" : "#7044D8",
              color: "#FFFFFF",
              fontSize: "14px",
              fontWeight: 700,
              cursor: loading ? "not-allowed" : "pointer",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: "9px",
            }}
          >
            {loading ? (
              <>
                <Loader2 size={17} />
                Generating and saving...
              </>
            ) : (
              <>
                <Sparkles size={17} />
                Generate & Save Draft
              </>
            )}
          </button>

          <p
            style={{
              color: "#64748B",
              fontSize: "11px",
              textAlign: "center",
              margin: "12px 0 0",
            }}
          >
            Generated content will be saved automatically as a draft.
          </p>
        </section>

        <section
          style={{
            background: "#151F32",
            border: "1px solid #26344A",
            borderRadius: "14px",
            padding: "24px",
            minHeight: "420px",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
            }}
          >
            <h2 style={{ fontSize: "17px", margin: 0 }}>
              Generated Content
            </h2>

            <span
              style={{
                fontSize: "11px",
                padding: "6px 10px",
                borderRadius: "20px",
                background: "rgba(112,68,216,0.18)",
                color: "#C4B5FD",
              }}
            >
              AI Powered
            </span>
          </div>

          {!generatedPost && !loading && (
            <div
              style={{
                minHeight: "330px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                textAlign: "center",
                color: "#64748B",
              }}
            >
              <FileText size={42} strokeWidth={1.3} />

              <h3 style={{ color: "#CBD5E1", fontSize: "15px" }}>
                Your content will appear here
              </h3>

              <p style={{ fontSize: "13px", maxWidth: "260px" }}>
                Enter your topic, choose your preferences, and let Gemini AI
                create your content.
              </p>
            </div>
          )}

          {loading && (
            <div
              style={{
                minHeight: "330px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: "14px",
                color: "#A78BFA",
              }}
            >
              <Loader2 size={34} />

              <p style={{ fontSize: "14px" }}>
                Gemini AI is creating your content...
              </p>

              <span style={{ color: "#64748B", fontSize: "12px" }}>
                Please wait. This can take a little time.
              </span>
            </div>
          )}

          {generatedPost && (
            <div>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "8px",
                  color: "#86EFAC",
                  fontSize: "12px",
                  marginBottom: "16px",
                }}
              >
                <CheckCircle size={16} />
                Successfully generated and saved as a draft
              </div>

              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  flexWrap: "wrap",
                  marginBottom: "16px",
                }}
              >
                {[
                  generatedPost.platform,
                  generatedPost.content_type,
                  generatedPost.status,
                ].map((item, index) => (
                  <span
                    key={`${item}-${index}`}
                    style={{
                      padding: "5px 9px",
                      borderRadius: "6px",
                      background: "#0B1424",
                      color: "#C4B5FD",
                      fontSize: "11px",
                    }}
                  >
                    {item}
                  </span>
                ))}
              </div>

              <label style={labelStyle}>Instagram caption</label>

              <textarea
                value={publishCaption}
                onChange={(event) => setPublishCaption(event.target.value)}
                rows={9}
                maxLength={2200}
                style={{
                  ...inputStyle,
                  resize: "vertical",
                  lineHeight: 1.7,
                  fontFamily: "inherit",
                }}
              />

              <p
                style={{
                  color: "#64748B",
                  fontSize: "11px",
                  textAlign: "right",
                  marginTop: "5px",
                }}
              >
                {publishCaption.length}/2200 characters
              </p>

              <button
                type="button"
                onClick={handleCopy}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "8px",
                  width: "100%",
                  marginTop: "10px",
                  padding: "12px",
                  background: "#26344A",
                  border: "1px solid #37465E",
                  borderRadius: "9px",
                  color: "#E2E8F0",
                  cursor: "pointer",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                <Copy size={15} />
                {copied ? "Copied!" : "Copy Caption"}
              </button>

              <div
                style={{
                  borderTop: "1px solid #29364B",
                  margin: "24px 0",
                }}
              />

              <h3
                style={{
                  fontSize: "16px",
                  display: "flex",
                  alignItems: "center",
                  gap: "9px",
                  marginBottom: "18px",
                }}
              >
                <Camera size={19} color="#A78BFA" />
                Publish to Instagram
              </h3>

              <label style={labelStyle}>
                <ImageIcon
                  size={14}
                  style={{
                    display: "inline",
                    verticalAlign: "middle",
                    marginRight: "6px",
                  }}
                />
                Upload an image from your Mac
              </label>

              <input
                ref={imageInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) =>
                  handleImageSelection(event.target.files?.[0])
                }
                style={{ display: "none" }}
              />

              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                disabled={uploadingImage}
                style={{
                  width: "100%",
                  padding: "13px",
                  border: "1px dashed #8B5CF6",
                  borderRadius: "9px",
                  background: "rgba(112,68,216,0.10)",
                  color: "#C4B5FD",
                  cursor: uploadingImage ? "wait" : "pointer",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {uploadingImage ? "Uploading image..." : "Choose Image"}
              </button>

              {selectedImageName && (
                <p style={{ color: "#CBD5E1", fontSize: "11px", marginTop: "8px" }}>
                  {selectedImageName}
                </p>
              )}

              {imagePreview && (
                <img
                  src={imagePreview}
                  alt="Selected Instagram post preview"
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: "300px",
                    objectFit: "contain",
                    marginTop: "12px",
                    borderRadius: "10px",
                    background: "#0B1424",
                  }}
                />
              )}

              <p
                style={{
                  color: "#64748B",
                  fontSize: "11px",
                  lineHeight: 1.6,
                  marginTop: "9px",
                }}
              >
                JPG, PNG, or WEBP · Maximum 10 MB. AgencyOS uploads the image
                and prepares a public URL for Instagram automatically.
              </p>

              <label style={{ ...labelStyle, marginTop: "18px" }}>
                Image URL (filled automatically after upload)
              </label>

              <input
                type="url"
                value={imageUrl}
                onChange={(event) => setImageUrl(event.target.value)}
                placeholder="Upload an image or paste a public image URL"
                style={inputStyle}
              />

              {publishError && (
                <div
                  style={{
                    display: "flex",
                    gap: "9px",
                    padding: "12px",
                    borderRadius: "9px",
                    background: "rgba(239,68,68,0.10)",
                    color: "#FCA5A5",
                    fontSize: "13px",
                    marginTop: "15px",
                  }}
                >
                  <AlertCircle size={17} />
                  <span>{publishError}</span>
                </div>
              )}

              {publishSuccess && (
                <div
                  style={{
                    display: "flex",
                    gap: "9px",
                    padding: "12px",
                    borderRadius: "9px",
                    background: "rgba(34,197,94,0.10)",
                    color: "#86EFAC",
                    fontSize: "13px",
                    marginTop: "15px",
                  }}
                >
                  <CheckCircle size={17} />
                  <span>{publishSuccess}</span>
                </div>
              )}

              <button
                type="button"
                onClick={handlePublishToInstagram}
                disabled={publishing || platform !== "Instagram"}
                style={{
                  width: "100%",
                  marginTop: "16px",
                  padding: "14px",
                  border: "none",
                  borderRadius: "9px",
                  background: publishing ? "#514078" : "#7044D8",
                  color: "#FFFFFF",
                  fontSize: "14px",
                  fontWeight: 700,
                  cursor: publishing ? "not-allowed" : "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "9px",
                }}
              >
                {publishing ? (
                  <>
                    <Loader2 size={17} />
                    Publishing to Instagram...
                  </>
                ) : (
                  <>
                    <Send size={17} />
                    Publish to Instagram
                  </>
                )}
              </button>

              <p
                style={{
                  color: "#64748B",
                  fontSize: "11px",
                  textAlign: "center",
                  marginTop: "12px",
                }}
              >
                This action publishes a real post to your connected Instagram
                account. Check the image and caption before publishing.
              </p>

              <p
                style={{
                  color: "#64748B",
                  fontSize: "11px",
                  marginTop: "14px",
                }}
              >
                Saved content ID: {generatedPost.id}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
