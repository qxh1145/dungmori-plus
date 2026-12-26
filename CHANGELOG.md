# Changelog

Mọi thay đổi đáng chú ý của extension được ghi ở đây.
Định dạng theo [Keep a Changelog 1.1.0](https://keepachangelog.com/vi/1.1.0/), phiên bản theo [Semantic Versioning 2.0.0](https://semver.org/lang/vi/).

## [0.22.1] - 2026-12-26
### Fixed
- Câu sắp xếp lưu vào Sổ tay không còn bị dính số phím vào chữ (ví dụ `学生1`). Mục đã lưu từ trước giữ nguyên.

## [0.22.0] - 2026-12-26
### Added
- Hỗ trợ Firefox 142 trở lên trên máy tính, dùng chung một gói cài đặt với Chrome/Brave.

### Fixed
- Firefox: đổi cài đặt trong popup rồi đóng popup ngay không còn bị mất thay đổi.

## [0.21.0] - 2026-12-21
### Added
- Nhấn `?` ở tab Bài tập để bật/tắt giải thích của câu hỏi hiện tại (tự tìm nút "Giải thích" hoặc selector `SEL.explainBtn`); nhấn `Esc` khi popup giải thích đang mở sẽ đóng popup trước khi thoát chế độ tập trung.

### Changed
- Phím `?` hoạt động theo ngữ cảnh: ở tab Bài tập bật/tắt giải thích câu hỏi, ở các màn khác vẫn mở bảng phím tắt.

## [0.20.0] - 2026-12-21
### Added
- Hỗ trợ trang thi thử (`.examApp` và `dungmori.com/test-online*`, không xin thêm quyền mới): chỉ bật phím `1–9` chọn đáp án (lọc bỏ nút nộp/xác nhận, `Enter` không nộp bài), dark mode, chế độ tập trung, bảng `?` và thống kê thời gian học.

## [0.19.0] - 2026-12-21
### Added
- Tab **Sao lưu** (`#data`) trong Sổ tay: xuất chọn lọc (Cài đặt, Sổ câu sai, Mốc video, Thống kê) ra JSON và nhập gộp an toàn (kiểm tra schema/kiểu dữ liệu, bỏ qua khóa sai kiểu kèm báo cáo, nhập lặp không trùng dữ liệu).

## [0.18.0] - 2026-12-21
### Added
- Câu sắp xếp: gắn số `1–9` lên các mảnh còn trong kho; nhấn `1–9` chọn mảnh, `Backspace` trả mảnh vừa xếp về kho, `Enter` kiểm tra / làm tiếp; khóa phím sau khi chấm và tắt khi tắt "Phím tắt trắc nghiệm".

## [0.17.0] - 2026-12-21
### Added
- Pomodoro (`Shift + Z`) đồng bộ giữa các tab qua `chrome.storage.local`, chip đếm lùi góc dưới trái (bấm để tạm dừng/tiếp tục), âm báo bíp một tab, tự dừng video khi hết phiên học (không tự phát lại sau nghỉ) và tùy chọn gắn với chế độ tập trung trong nhóm **Pomodoro** của popup.

## [0.16.0] - 2026-12-21
### Added
- Theo dõi thời gian học, thời gian xem video, số câu làm/sai và chuỗi ngày đạt mục tiêu; hiển thị thanh tiến độ hôm nay trong popup (nhóm Trạng thái) kèm cài đặt mục tiêu ngày (10–90 phút).
- Thêm tab **Thống kê** (`#stats`) trong Sổ tay với biểu đồ cột 30 ngày gần nhất, tổng 7/30 ngày và chuỗi hiện tại/dài nhất.

## [0.15.0] - 2026-12-21
### Added
- Phím `Shift + B` đánh dấu mốc video kèm ghi chú (tạm dừng khi nhập, Enter lưu, Esc bỏ, phát tiếp như trước), hiện vạch mốc trên thanh tiến trình và danh sách **Mốc của bài này** dưới video.
- Thêm tab **Mốc video** (`#bookmarks`) trong trang Sổ tay với liên kết nhảy thẳng tới đúng thời điểm (`#dmx-t=<giây>` rồi tự xóa hash mà không phá `history.state`).

## [0.14.0] - 2026-12-21
### Added
- Trang **Sổ tay** (`dashboard.html#notebook`) mở từ nút **Mở Sổ tay** trong popup: lọc Chưa thuộc/Đã thuộc/Tất cả, tìm kiếm, nhóm theo bài, đánh dấu đã thuộc, xóa kèm hoàn tác 5 giây và hiển thị `<ruby>` an toàn (không dùng `innerHTML`).
- Xuất CSV chuẩn Anki ≥ 2.1.54 (kèm tag `dungmori` và GUID ổn định để cập nhật không trùng khi import lại).

## [0.13.0] - 2026-12-21
### Added
- Tự động ghi lại câu làm sai (trắc nghiệm, điền từ, sắp xếp) vào bộ nhớ cục bộ `chrome.storage.local` (`nb:*`), giữ furigana dạng `日本[にほん]`, đếm số lần sai và giới hạn trần 2.000 mục.
- Thêm công tắc **Lưu câu làm sai** và bộ đếm câu chưa thuộc trong nhóm **Học tập** của popup.

## [0.12.0] - 2026-12-21
### Added
- Tự focus ô trống đầu tiên cho câu điền từ và bắt phím `Enter` ở pha capture (chống đụng hotkey gốc, bỏ qua IME) để chuyển ô kế → kiểm tra → làm tiếp.

## [0.11.0] - 2026-12-21
### Added
- Phím `R` ở tab Bài tập để nghe lại audio câu hỏi (ưu tiên `<audio>`, dự phòng nút phát SVG của câu nghe); không ảnh hưởng video bài học.

## [0.10.0] - 2026-12-21
### Added
- Tra từ nhanh: bôi đen chữ Nhật trong nội dung bài (1–30 ký tự, tự lọc bỏ `<rt>`/`<rp>`) hiện bong bóng mở Mazii hoặc Jisho. Chỉ gửi từ khi người dùng bấm nút.
- Thêm tùy chọn **Tra từ khi bôi đen** và **Từ điển mặc định** (Mazii/Jisho) trong popup (nhóm Học tập).

## [0.9.0] - 2026-12-21
### Added
- Lặp A–B để luyện shadowing: nhấn `A` lần 1 đặt điểm A, lần 2 đặt điểm B (cách ≥ 0,5 giây), lần 3 tắt; đánh dấu đoạn A–B ngay trên thanh tiến trình video.
- Thêm tùy chọn **Nghỉ giữa các lần lặp** (0–5 giây) trong popup (nhóm Video), vẫn hoạt động dự phòng khi chuyển tab ẩn hoặc dùng PiP.

## [0.8.0] - 2026-12-21
### Added
- Phím `Shift + F` và công tắc **Ẩn furigana** trong popup (nhóm Học tập) để ẩn `<rt>` không nhảy dòng và rê chuột xem lại từng từ.

## [0.7.0] - 2026-12-21
### Added
- Thêm chọn **Tốc độ phát** (0,5x – 2x, tự thêm giá trị lạ nếu đang đặt từ Video.js) và **Bước Shift + < / >** (0,1x hoặc 0,25x) trong nhóm Video của popup.

### Changed
- Đồng bộ tốc độ phát giữa popup, các tab và Video.js không còn gây vòng lặp ghi storage; dùng chung bước `rateStep` cho phím `Shift + < / >`.

## [0.6.0] - 2026-12-21
### Added
- Phím `N` / `Shift + N` để chuyển sang bài tiếp hoặc bài trước trong chương hiện tại (chạy ở cả tab Bài học lẫn Bài tập, kể cả khi mục lục đang ẩn).

## [0.5.0] - 2026-12-21
### Added
- Phím `0–9` (kể cả bàn phím số) tua nhanh tới 0–90% thời lượng video trong tab Bài học.
- Phím `I` bật/tắt Picture-in-Picture cho video trong tab Bài học (bỏ qua giữ phím lặp).

## [0.4.0] - 2026-12-20
### Added
- Tự động kiểm tra selector trên tab bài học và hiện trạng thái/cảnh báo kèm liên kết "Báo lỗi" ngay trong popup (không xin thêm quyền mới).

### Changed
- Sắp xếp lại popup theo nhóm (**Trạng thái**, **Học tập**, **Video**, **Giao diện**), phần giữa cuộn được và giới hạn chiều cao 600 px.

## [0.3.2] - 2026-12-20
### Changed
- Giảm tải `MutationObserver` khi phát video (bỏ qua thay đổi thuộc tính trong thanh điều khiển Video.js và DOM của extension) và chỉ quét lại header/mục lục khi cần.

## [0.3.1] - 2026-12-20
### Fixed
- Sửa lỗi bật Caps Lock rồi gõ `d` hoặc `p` bị nhận nhầm là `Shift + D` / `Shift + P`.
- Bỏ qua phím khi đang gõ bộ gõ (IME `isComposing` / mã 229).

### Changed
- Mở rộng lõi `content.js` với `ctx`, registry tính năng, hệ thống sự kiện, quản lý overlay và đo thời gian `ensureUI` (`window.__dmx.metrics`).

## [0.3.0] - 2026-12-20
### Added
- Đồng bộ cài đặt chung (phím tắt, gợi ý, giao diện, bộ màu, tốc độ phát, bố cục chương) qua `chrome.storage.sync` kèm gom ghi (debounce 800 ms) và tự di chuyển cài đặt cũ từ `storage.local` một lần.
- Thông báo nhắc tải lại trang khi extension vừa được cập nhật lúc tab bài học đang mở.

## [0.2.4] - 2026-12-20
### Added
- Hạ tầng kiểm thử: `node --test` (`tests/`), server và fixture DOM cục bộ (`dev/`), và checklist QA hồi quy (`docs/qa-checklist.md`).

## [0.2.3] - 2026-12-20
### Changed
- Gom toàn bộ giá trị cài đặt mặc định về một nguồn duy nhất (`shared/defaults.js`) dùng chung cho content script và popup.

## [0.2.2] - 2026-12-06
### Fixed
- Dark mode: ô điền từ (câu điền Hiragana) giờ hiện nền và viền đỏ khi sai, xanh khi đúng, cả lúc chấm và lúc xem lại bài.
