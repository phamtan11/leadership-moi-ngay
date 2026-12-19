# Ý tưởng & quyết định

## Ý tưởng đã chọn: app "Leadership mỗi ngày"

App web cá nhân giúp quản lý team học leadership và chiêm nghiệm hằng ngày.
Ưu tiên: có bản dùng thử sớm, rồi cải tiến dần.

## Quyết định đã chốt (2026-12-19)

| # | Câu hỏi | Quyết định | Lý do |
|---|---------|------------|-------|
| 1 | Chọn insight "Hôm nay" | Xoay vòng theo ngày, xen kẽ các chủ đề. Trong cùng ngày luôn là một insight | Đều đặn, không lặp chủ đề hai ngày liền |
| 2 | Chạy trên điện thoại | Bản thử: `scripts/serve.sh`, điện thoại cùng Wi-Fi. Sau này: GitHub Pages | Mở trực tiếp file bị chặn đọc JSON |
| 3 | Thiếu nguồn kiểm chứng | Bỏ insight hoặc thay nguồn, không bịa | Yêu cầu gốc |
| 4 | Nhập JSON | Gộp. Nếu trùng ngày thì hỏi ghi đè hay giữ bản hiện tại | An toàn, không mất dữ liệu |
| 5 | Ngôn ngữ nguồn | Nguồn tiếng Anh, nội dung viết lại bằng tiếng Việt | Phần lớn nguồn gốc là tiếng Anh |

## Giao diện v2 (2026-12-19)

Yêu cầu: "fancy hơn, mỗi triết lý có hình ảnh, có câu chuyện trích dẫn, không chỉ là đoạn text khô khan".

| # | Câu hỏi | Quyết định | Lý do |
|---|---------|------------|-------|
| 6 | Hướng thiết kế | Kiểu tạp chí nghệ thuật: tranh lớn ở đầu trang, rồi trích dẫn, câu chuyện, ý chính, hành động, chiêm nghiệm | Ảnh và câu chuyện kéo người đọc vào trước, phần lý thuyết đến sau |
| 7 | Nguồn hình ảnh | Tranh khắc gỗ Nhật thế kỷ 19 (13 Hokusai, 1 Hiroshige) từ The Met, phạm vi công cộng CC0 | Không lo bản quyền, có link gốc, cùng một dòng tranh nên cả app nhất quán |
| 8 | Màu | Mỗi bài một tông màu lấy từ tranh, dùng cho dải đầu trang, thẻ hành động và thanh trình duyệt | Mỗi ngày một không khí riêng |
| 9 | Chữ | Be Vietnam Pro cho chữ thường, Lora cho tiêu đề và trích dẫn, tự host | Cả hai vẽ dấu tiếng Việt chuẩn; tự host để không phụ thuộc dịch vụ ngoài |
| 10 | Câu chuyện, trích dẫn | Mỗi bài 1 câu chuyện có link nguồn, 1 trích dẫn kèm nguyên văn tiếng Anh | Người đọc tự đối chiếu được bản dịch |
| 11 | Tranh nói gì | Mỗi tranh có 1 câu "vì sao chọn tranh này" | Hình ảnh gắn với ý của bài, không chỉ để trang trí |
| 12 | Phần thưởng nhỏ | Con dấu "Đã thử" khi bấm nút, bộ sưu tập tranh sáng dần trong Nhật ký | Tạo động lực quay lại mà không cần điểm số |
| 13 | Dung lượng | Ảnh 2 cỡ: 1280px (~250KB) và 640px (~65KB); trình duyệt tự chọn | Điện thoại màn hình thường chỉ tải bản nhỏ |

## Chiến lược làm giàu nội dung (chốt 2026-12-19)

App giữ nguyên dạng tĩnh. Nội dung mới đi qua một dây chuyền có người duyệt, **không** để AI viết bài trực tiếp trong app
(cần server, API key, và mất khâu kiểm chứng "không bịa nguồn").

**Tìm → Kiểm chứng → Viết → Duyệt → Phát hành**

| Khâu | Cách làm |
|------|----------|
| Tìm (discovery) | Tín hiệu trong app: nút Hữu ích / Chưa hữu ích (kèm lý do), ô "Bạn đang vướng chuyện gì?", hành động chưa thử trong Nhật ký. Thêm: khoảng trống chủ đề, danh sách nguồn tin cậy |
| Kiểm chứng + viết | Skill Claude Code `/them-bai <chủ đề>`: tìm nguồn, tải trang gốc đối chiếu, viết JSON, tìm tranh CC0, chạy validator, để ở trạng thái nháp kèm ghi chú kiểm chứng |
| Duyệt | Người dùng đọc bản nháp và đồng ý trước khi đưa vào `insights.json` |
| Phát hành | git + GitHub Pages. Trường `addedOn` để hiện nhãn "Bài mới". Sau này: lịch chạy tự động trên cloud tạo bản nháp hằng tuần dưới dạng pull request |

Chủ đề ứng viên còn thiếu: tuyển người, cho nghỉ việc, quản lý cấp trên, quản lý thời gian, ra quyết định, quản lý từ xa.
Nguồn tin cậy ưu tiên: HBR, HBS Working Knowledge, Gallup, Google re:Work, sách kinh điển có trích dẫn kiểm được.

### Thứ tự thực hiện

1. **Bước 1 (xong 2026-12-19):** git + GitHub Pages (https://phamtan11.github.io/leadership-moi-ngay/); nút đánh giá bài;
   ô "Bạn đang vướng chuyện gì?". Cả hai đi vào file Xuất JSON để skill ở bước 2 đọc được.
2. **Bước 2 (xong 2026-12-19, chờ duyệt PR):** skill `/them-bai`; 2 chủ đề mới (Ra quyết định, Tuyển người), 4 bài;
   trường `addedOn` + nhãn "Mới"; hồ sơ kiểm chứng `docs/kiem-chung/`.
3. **Bước 3 (khi có khoảng 30 bài):** lộ trình theo mục tiêu, ôn lại bài đã thử sau 2–4 tuần, tổng kết tuần.

| # | Câu hỏi | Quyết định | Lý do |
|---|---------|------------|-------|
| 14 | Đánh giá theo ngày hay theo bài | Theo bài (`ratings[insightId]`), bấm lại để bỏ | Mục đích là biết bài nào/chủ đề nào có ích, không phụ thuộc ngày đọc |
| 15 | Lý do "chưa hữu ích" | 4 lựa chọn cố định: Đã biết rồi, Khó áp dụng, Không hợp đội tôi, Khó hiểu | Dễ bấm trên điện thoại, dễ tổng hợp hơn chữ tự do |
| 16 | Tín hiệu đi về đâu | Chỉ trong trình duyệt và file Xuất JSON (version 2). Không gửi đi đâu | Giữ lời hứa "dữ liệu chỉ nằm trên máy bạn" |
| 17 | Nhập file | Đánh giá mới hơn thắng; ghi chú trùng (cùng ngày, cùng chữ) bỏ qua; file version 1 vẫn nhập được | Gộp an toàn giữa điện thoại và máy tính |

| # | Câu hỏi | Quyết định | Lý do |
|---|---------|------------|-------|
| 18 | Chọn chủ đề khi chưa có tín hiệu | Ra quyết định, Tuyển người (từ danh sách khoảng trống) | Chưa có file Xuất JSON; hai mảng quản lý nào cũng gặp |
| 19 | Bản nháp nằm đâu | Viết thẳng vào `insights.json` trên nhánh riêng, mở pull request | Dùng git làm khâu duyệt: merge = đồng ý, `main` luôn là bản đã duyệt |
| 20 | Hồ sơ kiểm chứng | Bắt buộc với bài có `addedOn`, validator kiểm tra | Người duyệt thấy rõ cái gì đã đối chiếu, cái gì đã bỏ |
| 21 | Nhãn "Mới" | 30 ngày kể từ `addedOn`; thông báo ở Hôm nay chỉ cho người đã dùng app trước ngày đó | Người mới cài không cần biết bài nào "mới" |
| 22 | Tranh bị đổi bài trong ngày? | Chấp nhận: thêm bài làm đổi vòng xoay; ngày đã ghi chép thì giữ bài cũ | Đơn giản; ảnh hưởng nhỏ |

## Cách kiểm chứng nguồn

- Tìm bằng web search, rồi tải trang để đối chiếu nội dung và số liệu.
- Đã bỏ: con số "3,6 lần" của Gallup (không có trên trang), số "180 đội" của Project Aristotle (chỉ thấy ở nguồn thứ cấp).
- Phần `note` của mỗi nguồn ghi rõ giới hạn: link là tóm tắt hay bản gốc, có tranh cãi không, máy chủ có chặn tải tự động không.
- Bản v2 đã bỏ: chuyện bóng núi trong tranh Misaka không khớp với núi thật (không tìm được nguồn đọc được),
  chuyện "Advice Monster" (không kiểm chứng được), chuyện hai chị em chia quả cam (trang tìm được chỉ dùng làm ví dụ riêng,
  không ghi là của Fisher và Ury).
- Chuyện "cái cửa sổ ở phòng bên" (bài lợi ích và lập trường) lấy qua nguồn thứ cấp: một bài blog ghi rõ đây là ví dụ trong sách của Fisher và Ury.
- Tranh: Art Institute of Chicago chặn tải tự động, nên dùng The Met (API mở, CC0).

## Ý tưởng cho các bản sau

- [ ] Sửa câu trả lời của các ngày cũ ngay trong Nhật ký
- [ ] Nhắc nhở hằng ngày, cài app lên màn hình chính (PWA)
- [ ] Thêm insight. Mỗi insight mới phải qua `scripts/validate_insights.py`
- [ ] Tìm kiếm trong nhật ký, xem theo tuần hoặc theo chủ đề
- [ ] Nút chuyển sáng/tối thủ công (CSS đã hỗ trợ sẵn `data-theme`)
- [ ] Thêm bài thì thêm tranh cùng dòng khắc gỗ, kiểm tra bằng `scripts/validate_insights.py`
