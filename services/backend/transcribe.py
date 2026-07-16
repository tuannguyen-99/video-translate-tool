from faster_whisper import WhisperModel
import sys
import json
import os

os.environ["PYTHONIOENCODING"] = "utf-8"
audio_path = sys.argv[1]

model = WhisperModel(
    "deepdml/faster-whisper-large-v3-turbo-ct2",
    device="cpu",
    compute_type="float16"
)

segments, info = model.transcribe(audio_path)

result = []

for segment in segments:
    result.append({
        "start": segment.start,
        "end": segment.end,
        "text": segment.text
    })

output = json.dumps(
    result,
    ensure_ascii=True
)

sys.stdout.buffer.write(
    output.encode("utf-8")
)