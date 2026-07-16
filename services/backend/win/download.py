import asyncio
import sys
import json
import os

os.environ["PYTHONIOENCODING"] = "utf-8"

from f2.apps.douyin.handler import DouyinHandler
from f2.apps.douyin.dl import DouyinDownloader
from f2.apps.douyin.utils import AwemeIdFetcher

# Argument: url, cookie_file_path, output_dir
url = sys.argv[1]
cookie_file_path = sys.argv[2]
output_dir = sys.argv[3] if len(sys.argv) > 3 else "./downloads"

with open(cookie_file_path, "r", encoding="utf-8") as f:
    cookie = f.read().strip()


async def main():
    kwargs = {
        "headers": {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
            "Referer": "https://www.douyin.com/",
        },
        "cookie": cookie,
        "path": output_dir,
        "naming": "{create}_{desc}_{aweme_id}",
    }

    handler = DouyinHandler(kwargs)
    downloader = DouyinDownloader(kwargs)

    # Extract đúng aweme_id (dạng số) từ URL trước, hỗ trợ cả link ngắn (v.douyin.com)
    # lẫn link dài (www.douyin.com/video/...)
    aweme_id = await AwemeIdFetcher.get_aweme_id(url)

    # Lấy thông tin video
    aweme_data = await handler.fetch_one_video(aweme_id)

    # create_download_tasks(kwargs, aweme_datas, user_path)
    # LƯU Ý: phải convert aweme_data (filter object) sang dict bằng _to_dict()
    # trước khi truyền vào, nếu không sẽ tạo ra 0 task (downloader không nhận diện
    # được filter object như dữ liệu hợp lệ)
    await downloader.create_download_tasks(kwargs, aweme_data._to_dict(), output_dir)
    # execute_tasks() — chạy thật các task đã tạo ở trên
    await downloader.execute_tasks()

    return {
        "aweme_id": aweme_data._to_dict().get("aweme_id"),
        "desc": aweme_data._to_dict().get("desc"),
        "nickname": aweme_data._to_dict().get("nickname"),
        "output_dir": output_dir,
        "status": "success",
    }


if __name__ == "__main__":
    try:
        result = asyncio.run(main())
        output = json.dumps(result, ensure_ascii=True)
        sys.stdout.buffer.write(output.encode("utf-8"))
    except Exception as e:
        error_output = json.dumps({"status": "error", "message": str(e)}, ensure_ascii=True)
        sys.stderr.buffer.write(error_output.encode("utf-8"))
        sys.exit(1)