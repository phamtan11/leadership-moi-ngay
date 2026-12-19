# first-demo-project

Repo đầu tiên để thực hành một project nhỏ, với mục tiêu **học mọi thứ về Claude Code** sau khi đăng ký gói Pro.

## Mục tiêu

- Làm quen với quy trình làm việc cùng Claude Code (CLI và extension VS Code)
- Thử các tính năng chính: đọc/sửa code, chạy lệnh, git, slash command, skill, memory, hook
- Xây một project nhỏ từ đầu đến cuối và ghi lại những gì học được

## Bắt đầu

Yêu cầu:

- Tài khoản Claude Pro (hoặc cao hơn)
- Claude Code: cài theo hướng dẫn tại https://docs.claude.com/en/docs/claude-code
- (Tuỳ chọn) VS Code cùng extension Claude Code

Chạy Claude Code trong thư mục này:

```bash
cd first-demo-project
claude
```

## Lộ trình học gợi ý

| # | Chủ đề | Thử gì | Xong |
|---|--------|--------|------|
| 1 | Cơ bản | Hỏi về code, yêu cầu tạo/sửa file, chạy lệnh shell | [ ] |
| 2 | Git | `git init`, nhờ Claude viết commit message, tạo branch | [x] |
| 3 | `CLAUDE.md` | Chạy `/init` để tạo file hướng dẫn riêng cho project | [ ] |
| 4 | Slash command | `/help`, `/clear`, `/compact`, `/config`, `/model` | [ ] |
| 5 | Plan mode | Nhờ Claude lập kế hoạch trước khi code (Shift+Tab) | [ ] |
| 6 | Memory | Yêu cầu Claude ghi nhớ một sở thích cá nhân | [ ] |
| 7 | Code review | `/code-review`, `/simplify`, `/security-review` | [ ] |
| 8 | Permission & settings | Cấu hình `.claude/settings.json`, cho phép các lệnh hay dùng | [ ] |
| 9 | Hook | Tự động chạy formatter/test sau mỗi lần sửa file | [ ] |
| 10 | MCP & skill | Kết nối MCP server, thử hoặc tự viết một skill | [ ] |
| 11 | Subagent | Giao việc tìm kiếm/lập kế hoạch cho agent con | [ ] |
| 12 | GitHub | Đẩy repo lên GitHub, tạo PR bằng `gh`, thử `/ship` | [~] đã đẩy repo, bật Pages |

## Ý tưởng project nhỏ

Chọn một ý tưởng để luyện tập:

- **Todo CLI**: thêm, xoá, liệt kê công việc, lưu vào file JSON
- **Trang web cá nhân**: HTML/CSS/JS tĩnh
- **Script xử lý dữ liệu**: đọc CSV và xuất báo cáo tóm tắt
- **API nhỏ**: REST API với Express (Node.js) hoặc FastAPI (Python), có test

## App: Leadership mỗi ngày

App web cá nhân để học leadership và chiêm nghiệm hằng ngày (HTML/CSS/JS thuần, lưu bằng localStorage).

Mỗi bài học là một trang kiểu tạp chí: một bức tranh khắc gỗ Nhật Bản, một câu trích dẫn (kèm nguyên văn tiếng Anh),
một câu chuyện có nguồn, ý chính, một hành động để thử và một câu hỏi chiêm nghiệm. Màu của trang lấy theo tông của bức tranh.

- **Hôm nay**: bài của ngày, ô viết câu trả lời (tự lưu), nút "Tôi đã thử việc này" có con dấu "Đã thử"
- **Thư viện**: 18 bài dạng thẻ tranh, lọc theo 8 chủ đề hoặc theo "Mới" (bài thêm trong 30 ngày), bấm vào để đọc cả bài
- **Nhật ký**: thống kê, bộ sưu tập tranh (sáng lên khi bạn ghi chép với bài đó), xem lại theo ngày,
  đánh dấu hành động đã thử, ô "Bạn đang vướng chuyện gì với đội?", xuất/nhập JSON để sao lưu
- **Đánh giá bài**: cuối mỗi bài có nút "Hữu ích / Chưa hữu ích" (kèm lý do). Đánh giá và ghi chú vướng mắc
  nằm trong file Xuất JSON và được dùng để chọn chủ đề cho bài mới (xem chiến lược trong `docs/ideas.md`)
- **Hướng dẫn**: mục tiêu và tầm nhìn của app, vì sao nên dùng, một ngày dùng app trong 5 phút, nên xem gì ở mỗi trang, cách sao lưu. Lần đầu mở app, trang Hôm nay có lời mời xem hướng dẫn

Chạy thử trên máy:

```bash
./scripts/serve.sh            # rồi mở http://localhost:8000
python3 scripts/validate_insights.py   # kiểm tra data/insights.json sau khi sửa nội dung
```

**Thêm bài mới:** trong Claude Code gõ `/them-bai` (hoặc `/them-bai quản lý từ xa`). Claude tìm nguồn, đối chiếu trang gốc,
viết bài, tìm tranh CC0, ghi hồ sơ kiểm chứng vào `docs/kiem-chung/` rồi mở pull request. Bạn đọc và bấm Merge để phát hành.

Không mở trực tiếp `index.html` bằng cách nhấp đúp: trình duyệt sẽ chặn đọc `insights.json`.

**Bản online:** https://phamtan11.github.io/leadership-moi-ngay/ (GitHub Pages, tự cập nhật mỗi lần đẩy lên nhánh `main`).
Mở trên điện thoại rồi "Thêm vào màn hình chính" để dùng như app.
File `.nojekyll` báo cho GitHub phục vụ nguyên các file, không xử lý qua Jekyll.

## Cấu trúc thư mục

```
first-demo-project/
├── index.html         # Khung app: 4 tab Hôm nay / Thư viện / Nhật ký / Hướng dẫn
├── css/style.css      # Giao diện: kiểu tạp chí, chữ lớn, có chế độ tối
├── js/app.js          # Toàn bộ logic: xoay vòng bài, trang bài, lưu, nhật ký, xuất/nhập
├── data/insights.json # 18 bài: insight, trích dẫn, câu chuyện, tranh, nguồn đã kiểm chứng
├── assets/
│   ├── art/           # 18 tranh khắc gỗ (1280px) + art/thumb/ (640px), phạm vi công cộng
│   └── fonts/         # Be Vietnam Pro + Lora, tự host, kèm giấy phép OFL
├── scripts/
│   ├── serve.sh               # Chạy server tĩnh để thử app
│   └── validate_insights.py   # Kiểm tra insights.json: trường, link https, tranh đúng kích thước, hồ sơ kiểm chứng
├── docs/
│   ├── ideas.md         # Trao đổi ý tưởng & các quyết định đã chốt
│   ├── kiem-chung/      # Hồ sơ kiểm chứng của từng bài mới
│   └── learning-log.md  # Nhật ký học tập chi tiết
├── .claude/skills/them-bai/  # Skill /them-bai: quy trình thêm bài có kiểm chứng
├── .gitignore
└── README.md
```

## Nhật ký học tập

Ghi lại những điều đã học sau mỗi buổi:

- **2026-12-18**: Tạo repo và README đầu tiên với Claude Code.
- **2026-12-19**: Tạo cấu trúc thư mục, chốt ý tưởng và làm bản dùng thử app "Leadership mỗi ngày" (xem `docs/learning-log.md`).
- **2026-12-19**: Làm lại giao diện: mỗi bài có tranh, câu chuyện và trích dẫn có nguồn.
- **2026-12-19**: Chốt chiến lược làm giàu nội dung; thêm nút đánh giá bài, ô ghi chú vướng mắc; khởi tạo git.
- **2026-12-19**: Skill `/them-bai`; thêm 4 bài, 2 chủ đề (Ra quyết định, Tuyển người); nhãn "Mới"; hồ sơ kiểm chứng.

## Ghi công

- **Tranh**: tranh khắc gỗ của Katsushika Hokusai và Utagawa Hiroshige, thuộc phạm vi công cộng (CC0),
  từ chương trình Open Access của The Metropolitan Museum of Art. Mỗi bài có link tới trang tác phẩm.
- **Font**: Be Vietnam Pro và Lora, giấy phép SIL Open Font License 1.1 (xem `assets/fonts/OFL-*.txt`).

## Tài liệu tham khảo

- Tài liệu Claude Code: https://docs.claude.com/en/docs/claude-code
- Trong Claude Code, gõ `/help` để xem lệnh, hoặc hỏi thẳng "Claude Code có làm được X không?"
