# Hồ sơ kiểm chứng

Mỗi bài mới (có trường `addedOn` trong `data/insights.json`) có một file ở đây, tên trùng `id` của bài.
`scripts/validate_insights.py` báo lỗi nếu thiếu file.

Mỗi file ghi:

- **Đã đối chiếu:** từng câu trích và từng con số, kèm trang gốc đã mở để đối chiếu.
- **Đã bỏ:** những gì tìm thấy nhưng không kiểm chứng được, và lý do.
- **Giới hạn:** tường phí, nguồn thứ cấp, số liệu tự báo cáo…
- **Tranh:** số hiệu tác phẩm trên The Met, tình trạng CC0.

Người duyệt đọc file này cùng bài trong app, rồi merge pull request nếu đồng ý.
