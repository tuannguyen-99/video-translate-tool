from faster_whisper import WhisperModel
import sys
import json
import os

os.environ["PYTHONIOENCODING"] = "utf-8"
audio_path = sys.argv[1]

model = WhisperModel(
    "small",
    device="cpu",
    compute_type="int8"
)

segments, info = model.transcribe(audio_path, vad_filter=True)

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