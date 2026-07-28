from huggingface_hub import snapshot_download
import os

base_dir = os.path.dirname(os.path.abspath(__file__))
model_dir = os.path.join(base_dir, "..", "models", "large-v3-turbo")
model_dir = os.path.abspath(model_dir)

os.makedirs(model_dir, exist_ok=True)

snapshot_download(
    repo_id="deepdml/faster-whisper-large-v3-turbo-ct2",
    local_dir=model_dir,
    resume_download=True
)

print("Download completed!")