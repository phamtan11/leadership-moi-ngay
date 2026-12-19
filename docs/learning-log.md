# Nhật ký học tập chi tiết

Mỗi buổi ghi lại: đã thử gì, kết quả, điều rút ra.

## 2026-12-18
- Tạo repo và README đầu tiên với Claude Code.

## 2026-12-19
- Tạo cấu trúc thư mục chính: `src/`, `tests/`, `docs/`, `scripts/`, `data/`.
- Chốt ý tưởng app "Leadership mỗi ngày", làm bản dùng thử đầu tiên.
- Claude dùng web search để tìm nguồn, rồi tải trang về đối chiếu. Một số số liệu thấy trong kết quả tìm kiếm nhưng không có trên trang gốc nên bị bỏ. Bài học: kết quả tìm kiếm chưa phải là kiểm chứng.
- Claude test app bằng Chrome headless: dựng trang test tạm, giả lập gõ chữ, tick, nhập file JSON.
- Yêu cầu "fancy hơn": Claude tìm hiểu cách trình bày, chọn hướng tạp chí nghệ thuật. Mỗi bài có tranh, câu chuyện, trích dẫn.
- Tranh lấy qua API mở của The Met (CC0), nén bằng `sips` có sẵn trên macOS, font tải về tự host.
- Bài học về API: bản cũ có thể bị khai tử (search v1 đã ngừng, phải dùng v1.1); gọi quá nhanh bị chặn (403), phải chậm lại; có trang chặn hẳn bot.
- Bài học về test giao diện: Chrome headless không cho cửa sổ hẹp dưới 500px nên dùng iframe 390px. Ảnh chụp đôi khi bắt hiệu ứng giữa chừng, nên chụp lại trước khi kết luận là lỗi.
- Bộ test tự động 39 mục (lưu, tải lại, nhập JSON, lọc, mở bài, xoay vòng 14 ngày, ảnh, font): đạt hết.
- Trao đổi chiến lược: app vẫn tĩnh, nội dung mới đi qua dây chuyền Tìm → Kiểm chứng → Viết → Duyệt → Phát hành (ghi trong `docs/ideas.md`).
- Bước 1: thêm nút "Hữu ích / Chưa hữu ích" và ô "Bạn đang vướng chuyện gì?". Thêm 31 test mới (tổng 70), đạt hết.
  Bài học: test tự động cũng có thể sai. Hai lỗi đầu tiên là do harness (bấm nút bằng script thì không có focus;
  đọc nhầm thông báo cũ), không phải do app. Phải đọc kỹ trước khi sửa code.
- Chụp màn hình phát hiện lỗi mà test không thấy: các lý do bị tràn ngang, chữ "Hướng dẫn" ở thanh tab bị xuống dòng trên màn 360px.
- Khởi tạo git (`git init`), commit đầu tiên.
- Đẩy lên GitHub bằng `gh repo create --public --source=. --push`, bật Pages bằng `gh api .../pages`. Bản dựng đầu mất khoảng 40 giây.
  Commit dùng email ẩn danh `…@users.noreply.github.com` để email thật không lộ trên repo công khai.
- Bước 2: viết skill `.claude/skills/them-bai/SKILL.md`. Skill là file hướng dẫn: gõ `/them-bai` thì Claude làm theo đúng quy trình đó.
- Chạy thử quy trình cho 4 bài. Bài HBR có tường phí: đối chiếu qua một bản PDF có đoạn mở đầu khớp từng chữ với HBR,
  ghi rõ trong hồ sơ kiểm chứng. Những gì chỉ thấy trong kết quả tìm kiếm thì bỏ.
- Bài học về test: trình duyệt cache cả file test lẫn file dữ liệu, nên chạy lại test bằng profile mới hoặc tắt cache.
  Ảnh nhỏ 640px ở khung 390px là đúng (srcset), test sai khi đòi ảnh 1280px.
- Tổng 86 test (39 + 31 + 16), đạt hết.
