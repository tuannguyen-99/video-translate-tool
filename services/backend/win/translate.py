import sys
import json
import time
from deep_translator import GoogleTranslator
import os

os.environ["PYTHONIOENCODING"] = "utf-8"


texts = json.loads(sys.argv[1])

translator = GoogleTranslator(
    source='zh-CN',
    target='vi'
)

translated = []

# translated = [
#     translator.translate(text)
#     for text in texts
# ]

for text in texts:
    # Bỏ qua chuỗi rỗng
    if not text or not text.strip():
        translated.append("")
        continue

    success = False

    # Retry tối đa 3 lần
    for _ in range(3):
        try:
            result = translator.translate(text)
            translated.append(result)
            success = True
            break
        except Exception:
            time.sleep(1)

    # Nếu vẫn lỗi thì giữ nguyên tiếng Trung
    if not success:
        translated.append(text)


output = json.dumps(
    translated,
    ensure_ascii=True
)

sys.stdout.write(output)