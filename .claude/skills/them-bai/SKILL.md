---
name: them-bai
description: Thêm bài học mới (có nguồn kiểm chứng, tranh CC0) vào app "Leadership mỗi ngày". Dùng khi người dùng gõ /them-bai, hoặc nhờ thêm bài, thêm chủ đề, làm giàu nội dung cho data/insights.json.
argument-hint: "[chủ đề hoặc tình huống, bỏ trống để tự chọn theo tín hiệu]"
---

# /them-bai: thêm bài mới cho "Leadership mỗi ngày"

Quy trình: **Tìm → Kiểm chứng → Viết → Duyệt → Phát hành.** Kết quả là một pull request chờ người dùng duyệt.
Claude không tự merge: bấm merge chính là bước "Duyệt".

Nguyên tắc gốc của app, không có ngoại lệ: **Không bịa nguồn hay số liệu. Không kiểm chứng được thì bỏ.**

Trả lời người dùng bằng tiếng Việt, ngắn gọn, và nói rõ đang ở bước nào.

## 0. Chuẩn bị

- `git status` phải sạch. Tạo nhánh mới từ `main` mới nhất: `git switch main && git pull && git switch -c bai-moi-YYYY-MM-DD`.
- Đọc `data/insights.json` (topics, các bài đã có, tranh đã dùng) và `docs/ideas.md` (chiến lược, chủ đề ứng viên).

## 1. Tìm: chọn chủ đề

Thứ tự ưu tiên:

1. **Đối số của lệnh** (`$ARGUMENTS`), nếu người dùng nêu chủ đề hay tình huống.
2. **Tín hiệu từ app.** Hỏi người dùng file Xuất JSON mới nhất ở đâu (thường là `~/Downloads/leadership-nhat-ky-*.json`).
   Chỉ đọc khi họ đồng ý, và chỉ đọc các trường cần thiết. Đây là nhật ký cá nhân: không chép nội dung câu trả lời
   vào repo, commit hay PR.
   - `wishes[]`: tình huống người dùng đang vướng. Đây là tín hiệu mạnh nhất.
   - `ratings{id: {vote, reason}}`: gom theo chủ đề. "Đã biết rồi" nghĩa là cần bài sâu hơn. "Khó áp dụng" nghĩa là
     cần hành động cụ thể hơn. "Không hợp đội tôi" nghĩa là cần bối cảnh khác.
   - `entries`: bài nào chưa thử, chủ đề nào ít ghi chép.
3. **Khoảng trống chủ đề** ghi trong `docs/ideas.md`.

Nói với người dùng 1–2 câu: chọn chủ đề gì và vì sao. Mặc định mỗi lần chạy thêm **2–4 bài**. Chủ đề mới nên có ít nhất 2 bài.

## 2. Kiểm chứng: tìm và đối chiếu nguồn

- Tìm bằng WebSearch, gửi nhiều truy vấn cùng lúc. Ưu tiên nguồn gốc: bài báo khoa học (PubMed/DOI), HBR,
  HBS Working Knowledge, Gallup, Google re:Work, MIT Sloan, thư hay bài viết của chính tác giả, trang chính thức của tổ chức.
- **Kết quả tìm kiếm chưa phải là kiểm chứng.** Mỗi câu trích nguyên văn và mỗi con số phải được thấy trên trang gốc
  đã mở (công cụ WebFetch, hoặc agent `web-fetch` nếu không có WebFetch). Nhờ agent chép nguyên văn những đoạn cần dùng.
- Trang có tường phí: dùng phần đọc được. Nếu đối chiếu qua bản sao (PDF, bản đăng lại), phải so một đoạn trùng với
  trang chính thức, rồi ghi rõ điều đó trong hồ sơ. Link trong app luôn trỏ về bản chính thức.
- Không mở được trang gốc thì **bỏ** câu hoặc con số đó, kể cả khi nhiều trang thứ cấp lặp lại.
- Gắn loại nguồn đúng: `nghien-cuu` (có dữ liệu), `sach`, `kinh-nghiem` (hướng dẫn hay kinh nghiệm người làm nghề).

## 3. Viết bài (JSON)

Thêm vào cuối mảng `insights` trong `data/insights.json`, giữ nguyên kiểu định dạng tay của file (đừng dump lại cả file).
Chủ đề mới thì thêm vào `topics` (`id` là a-z0-9 và gạch nối, `label` ngắn, có dấu).

Các trường (xem bài có sẵn để làm mẫu):

| Trường | Ghi chú |
|---|---|
| `id` | `<chủ đề>-<ý chính>`, a-z0-9 và gạch nối, không trùng |
| `topic`, `addedOn` | `addedOn` = ngày hôm nay, dạng YYYY-MM-DD |
| `title` | Một câu hành động, tối đa khoảng 12 từ |
| `explanation` | 3–5 câu: ý chính, vì sao đúng (nêu nguồn), khi nào dùng |
| `action` | Một việc làm được trong tuần này, cụ thể tới mức biết bắt đầu từ đâu |
| `question` | Câu hỏi chiêm nghiệm về tình huống thật của người đọc |
| `quote` | `text` (bản dịch), `original` (nguyên văn đã đối chiếu), `by`, `where`, `url` |
| `story` | `label`, `title`, `text` (4–6 câu, chỉ chứa chi tiết có trong nguồn), `source{name,url}`, tuỳ chọn `stat` |
| `art` | Xem bước 4 |
| `source` | `type`, `name`, `url`, `note` (ghi rõ giới hạn: tường phí, dữ liệu nội bộ, tự báo cáo…) |

Văn phong: tiếng Việt tự nhiên, câu ngắn, dùng ngoặc “ ” và dấu ’ như bài cũ. Không thêm chi tiết "cho hay" mà nguồn không có.

## 4. Tranh (The Met, CC0)

- Chọn tranh khắc gỗ Nhật thế kỷ 19 (Hokusai, Hiroshige) có ý gắn với bài. **Không dùng lại** tranh đã có trong `assets/art/`.
- Tìm: `https://collectionapi.metmuseum.org/public/collection/v1.1/search?hasImages=true&q=...`
  (bản v1 của search đã ngừng). Xem chi tiết: `.../public/collection/v1/objects/<id>`. Cần `isPublicDomain: true`.
  Gọi chậm (~1 giây mỗi lần), dùng User-Agent chung, không chứa thông tin cá nhân.
- Tải `primaryImage` vào scratchpad. Xem ảnh, rồi cắt viền giấy và nén bằng `sips` (macOS):
  ```bash
  sips -c <cao> <rộng> --cropOffset <y> <x> goc.jpg --out full.jpg
  sips -s format jpeg -s formatOptions 62 -Z 1280 full.jpg --out assets/art/<file>.jpg
  sips -s format jpeg -s formatOptions 60 -Z 640  full.jpg --out assets/art/thumb/<file>.jpg
  ```
  Mục tiêu: bản lớn khoảng 200–300 KB, bản nhỏ khoảng 60–80 KB.
- `art`: `file`, `w`, `h` (đúng kích thước bản 1280), `focus` ("x% y%" chỗ quan trọng khi bị cắt), `tone` (màu tối lấy
  từ tranh, chữ trắng đọc rõ trên đó, khác các bài cùng chủ đề), `title` (tên tiếng Anh của The Met), `titleVi`, `artist`,
  `date` ("khoảng 1830–32"), `series` (viết giống bài cũ cùng loạt), `url` (trang tác phẩm), `alt` (tả đúng những gì thấy
  trong tranh), `why` (một câu nối tranh với ý của bài).

## 5. Hồ sơ kiểm chứng

Mỗi bài một file `docs/kiem-chung/<id>.md` theo mẫu trong `docs/kiem-chung/README.md`:
**Đã đối chiếu** (nguyên văn + link), **Giới hạn**, **Đã bỏ** (và vì sao), **Tranh** (số hiệu The Met, CC0).

## 6. Kiểm tra

- `python3 scripts/validate_insights.py` phải ra `OK`. Validator kiểm cả hồ sơ kiểm chứng và kích thước ảnh.
- Chạy `./scripts/serve.sh`, mở từng bài mới qua `#/bai/<id>` (Chrome headless hoặc trình duyệt) để chắc trang hiện
  đủ tranh, trích dẫn và câu chuyện, không có lỗi console. Trong Thư viện phải thấy chip "Mới".
- Cập nhật số bài và số chủ đề nếu README có nhắc.

## 7. Phát hành qua pull request

- Commit trên nhánh `bai-moi-…`, message tiếng Việt liệt kê các bài.
- Đẩy nhánh và mở PR bằng `gh pr create`. Gọi `/them-bai` đã là đồng ý cho bước này. Thân PR gồm:
  - Bảng: tiêu đề bài, chủ đề, loại nguồn, link nguồn.
  - Với mỗi bài: những gì **đã bỏ** vì không kiểm chứng được.
  - Link tới từng hồ sơ trong `docs/kiem-chung/`.
  - Cách xem trước: `git switch <nhánh> && ./scripts/serve.sh`.
- **Không merge.** Báo người dùng link PR và nói rõ: đọc bài cùng hồ sơ kiểm chứng, bấm Merge trên GitHub nếu đồng ý.
  Khoảng 1 phút sau khi merge, GitHub Pages tự cập nhật app online.
