# Dungmori Study Plus (v0.22.0)

Extension cho Chrome/Brave và Firefox giúp học trên trang bài học của Dungmori nhanh hơn. Nó chỉ thay đổi giao diện phía trình duyệt, không đụng tới tài khoản hay dữ liệu của Dungmori.

## Cài đặt

Chrome/Brave và Firefox dùng chung một file `dungmori-plus.zip`.

### Chrome / Brave

1. Giải nén file `dungmori-plus.zip` vào thư mục `dungmori-plus` (file zip không có sẵn thư mục bọc ngoài).
2. Mở `chrome://extensions` và bật **Developer mode** (góc trên bên phải).
3. Bấm **Load unpacked** rồi chọn thư mục `dungmori-plus` đó.
4. Tải lại trang bài học Dungmori. Bấm `?` để xem bảng phím tắt.

Muốn cập nhật bản mới: chép đè thư mục, rồi bấm nút ↻ của extension trong `chrome://extensions`.

### Firefox (142 trở lên)

Chỉ hỗ trợ Firefox trên máy tính (đã thử trên Firefox 162), chưa thử trên Android.

1. Mở `about:debugging#/runtime/this-firefox`.
2. Bấm **Load Temporary Add-on…** rồi chọn file `dungmori-plus.zip` (hoặc `manifest.json` trong thư mục đã giải nén).
3. Tải lại trang bài học Dungmori. Bấm `?` để xem bảng phím tắt.

Cài kiểu này là tạm thời: extension mất khi đóng Firefox.

Muốn cài lâu dài thì extension phải được ký (Firefox bản thường chỉ cài được add-on đã ký). Có thể tự ký để dùng riêng, không cần đăng công khai lên store: tạo API key tại <https://addons.mozilla.org/developers/addon/api/key/>, giải nén zip rồi chạy lệnh dưới. Lệnh này tải extension lên Mozilla để ký và trả về file `.xpi`. Không lưu API key vào repo.

```bash
npx web-ext sign --channel=unlisted --source-dir=<thư mục đã giải nén> --api-key=… --api-secret=…
```

## Tính năng

- **Trắc nghiệm bằng bàn phím:** phím 1–4 (tới 9) chọn đáp án, trang chấm ngay; Enter để LÀM TIẾP; phím `R` nghe lại audio câu hỏi (nếu câu có `<audio>` hoặc nút phát SVG `toggleMp3`); phím `?` bật/tắt giải thích của câu hiện tại (các tab khác `?` vẫn mở bảng phím tắt). Câu điền từ tự focus ô trống đầu tiên và dùng `Enter` để sang ô kế → kiểm tra → làm tiếp (tôn trọng bộ gõ IME). Câu sắp xếp tự gắn số `1–9` lên mảnh còn lại (`1–9` chọn mảnh, `Backspace` bỏ mảnh vừa xếp, `Enter` kiểm tra/làm tiếp). Sau khi đã chấm, phím số bị khóa để không chọn nhầm.
- **Video:** luôn đúng tỉ lệ 16:9 (không còn viền đen). Có phím tắt kiểu YouTube, tua nhanh theo % (`0–9`), Picture-in-Picture (`I`), lặp A–B cho shadowing (`A`, tùy chọn nghỉ 0–5 giây trong popup), đánh dấu mốc kèm ghi chú (`Shift + B`, xem lại ở tab Mốc video trong Sổ tay), chọn tốc độ phát ngay trong popup (tùy chọn bước `0,1x` hoặc `0,25x`) và nhớ tốc độ cho các bài sau.
- **Theater mode (T hoặc nút trên thanh video):** video giãn hết chiều ngang, không cần full screen. Cuộn xuống có khối **Bài trong chương** với nút đổi danh sách dọc ↔ hàng ngang.
- **Kéo giãn video:** rê chuột vào video, kéo tay nắm ở góc dưới phải (giữ Shift để kéo tự do). Double-click tay nắm để về mặc định.
- **Mục lục gắn cột:** không còn che nội dung. Có 3 trạng thái: mở rộng (kéo mép trái để đổi độ rộng), thu gọn thành thanh mỏng, ẩn. Nút "Ẩn" của trang sẽ thu mục lục về thanh mỏng.
- **Chế độ tập trung (Z):** ẩn header và mục lục.
- **Chuyển bài nhanh (N / Shift + N):** sang bài tiếp hoặc bài trước ngay trong chương hiện tại, kể cả khi mục lục đang thu gọn hoặc ẩn.
- **Ẩn/hiện furigana (Shift + F):** ẩn toàn bộ `<rt>` mà không làm xê dịch dòng chữ; rê chuột lên từng từ để xem cách đọc. Có công tắc đồng bộ trong popup (nhóm Học tập).
- **Tra từ nhanh (Mazii / Jisho):** bôi đen chữ tiếng Nhật (1–30 ký tự, tự bỏ furigana `<rt>`/`<rp>`) để hiện bong bóng tra từ. Dữ liệu chỉ được mở sang Mazii/Jisho khi bạn bấm nút.
- **Sổ câu sai tự động & trang Sổ tay:** mỗi câu làm sai (trắc nghiệm, điền từ, sắp xếp) tự được ghi cục bộ kèm furigana dạng `日本[にほん]`. Mở **Sổ tay** từ popup để lọc, tìm kiếm, đánh dấu đã thuộc/xóa (kèm hoàn tác 5 giây), **xuất CSV cho Anki**, xem **Mốc video**, **Thống kê** và **Sao lưu** (xuất/nhập JSON gộp an toàn, nhập lặp không trùng).
- **Thời gian học & chuỗi ngày:** tự ghi nhận thời gian học (khi đang tập trung hoặc nghe video) và số câu làm/sai; xem thanh tiến độ trong popup và biểu đồ 30 ngày trong tab **Thống kê** của Sổ tay. *Giới hạn:* mở 2 tab cùng phát video thì thời gian có thể bị đếm trùng.
- **Pomodoro (Shift + Z):** đồng hồ học/nghỉ đồng bộ giữa các tab, có thể gắn với chế độ tập trung (`Z`), âm báo WebAudio khi hết phiên (chỉ báo ở 1 tab), tự dừng video khi vào giờ nghỉ và không tự phát lại sau nghỉ.
- **Trang thi thử (`.examApp` & `/test-online`):** chỉ bật phím `1–9` chọn đáp án câu đang hiện (hoặc gần giữa màn hình nhất), dark mode, chế độ tập trung (`Z`), `?` và theo dõi thời gian học. Không can thiệp bố cục, không ghi sổ câu sai và **không bao giờ tự nộp bài** (Enter không nộp).
- **Dark mode (Shift + D) với 3 bộ màu (Shift + P hoặc chọn trong popup):**
    - *Rừng đêm* (mặc định): xanh rêu ngả teal, cùng họ màu với thương hiệu Dungmori.
    - *Than chì*: xám lạnh trung tính, màu nhấn xanh lá nổi bật nhất.
    - *Sepia đêm*: nâu ấm, ít ánh sáng xanh, dễ chịu khi học buổi tối.

  Cả 3 bộ theo cùng nguyên tắc: nền không đen tuyệt đối và chữ không trắng tuyệt đối; màu trung tính được nhuộm cùng sắc độ với bộ màu; phân tầng bằng độ sáng (nền < thẻ < thẻ nổi < đường kẻ); tỉ lệ 60-30-10 với màu nhấn xanh lá; tương phản đạt WCAG (chữ chính ≥ 12:1, chữ phụ ≥ 7:1, chữ mờ ≥ 4.5:1).
- **Popup cài đặt:** bấm biểu tượng extension để xem trạng thái hoạt động (tự cảnh báo khi Dungmori đổi giao diện làm thiếu selector), bật/tắt từng nhóm tính năng (**Học tập**, **Video**, **Giao diện**) hoặc đặt lại kích thước. Cài đặt chung (giao diện, phím tắt, tốc độ…) được đồng bộ qua `chrome.storage.sync` (Firefox: qua Firefox Sync); kích thước màn hình (`theater`, mục lục, video) lưu riêng theo từng máy.

## Phím tắt

| Phím | Hành động | Ở đâu |
| --- | --- | --- |
| 1 – 4 (tới 9) | Chọn đáp án | Tab Bài tập |
| Enter | Làm tiếp | Tab Bài tập |
| Enter (ô điền từ) | Sang ô kế / kiểm tra / làm tiếp | Câu điền từ |
| 1 – 9 · ⌫ (câu sắp xếp) | Chọn mảnh · bỏ mảnh vừa xếp | Câu sắp xếp |
| 1 – 9 | Chọn đáp án (không tự nộp bài) | Trang thi thử |
| R | Nghe lại audio câu hỏi | Tab Bài tập |
| Space / K | Phát / dừng | Mọi nơi |
| J / L | Lùi / tua 10 giây | Tab Bài học |
| ← / → | Lùi / tua 5 giây | Tab Bài học |
| R | Nghe lại 5 giây | Tab Bài học |
| 0 – 9 | Tua tới 0–90% video | Tab Bài học |
| I | Picture-in-Picture | Tab Bài học |
| A | Lặp A–B: đặt A → đặt B → tắt | Tab Bài học |
| Shift + B | Đánh dấu mốc video kèm ghi chú | Tab Bài học |
| ↑ / ↓ | Âm lượng | Khi trỏ chuột trên video |
| Shift + < / > | Giảm / tăng tốc độ (bước chỉnh trong popup) | Tab Bài học |
| M | Tắt / bật tiếng | Tab Bài học |
| F | Full screen | Tab Bài học |
| T | Theater mode | Mọi nơi |
| B | Mục lục: mở rộng → thu gọn → ẩn | Mọi nơi |
| N / Shift + N | Bài tiếp / bài trước | Mọi nơi |
| Shift + F | Ẩn / hiện furigana | Mọi nơi |
| / | Tìm bài học | Mọi nơi |
| Z | Chế độ tập trung | Mọi nơi |
| Shift + Z | Bật / tắt Pomodoro | Mọi nơi |
| Shift + D | Sáng / tối / theo hệ thống | Mọi nơi |
| Shift + P | Đổi bộ màu tối | Mọi nơi |
| ? | Bảng phím tắt (tab Bài tập: bật / tắt giải thích câu hiện tại) | Mọi nơi |
| Esc | Đóng bảng / thoát tập trung | Mọi nơi |

Phím tắt tự tắt khi bạn đang gõ trong ô nhập, và không đụng tới tổ hợp Ctrl / Cmd / Alt.

Phím `I` phụ thuộc API Picture-in-Picture của trình duyệt. Trên bản Firefox chưa có API này, extension hiện thông báo; bạn vẫn dùng được nút PiP của Firefox trên video.

## Nhập CSV vào Anki

1. Mở trang **Sổ tay** từ popup → lọc danh sách cần ôn → bấm **Xuất CSV (Anki)**.
2. Mở Anki (phiên bản ≥ 2.1.54) → **File → Import** → chọn file `dungmori-cau-sai-YYYYMMDD.csv`.
3. Chọn **Note type: Basic** (cột 1 = Mặt trước kèm `<ruby>`, cột 2 = Mặt sau, cột 3 = Tag `dungmori`, cột 4 = GUID để cập nhật thay vì tạo trùng khi import lại).

## Dữ liệu và quyền riêng tư

- Cài đặt giao diện và phím tắt nhỏ được lưu qua `chrome.storage.sync` (Chrome đồng bộ theo tài khoản Chrome, Firefox đồng bộ qua Firefox Sync bằng tài khoản Mozilla, không phải tài khoản Google). Kích thước màn hình (`theater`, mục lục, video) lưu ở `chrome.storage.local`.
- Dữ liệu học tập (sổ câu sai `nb:*`, mốc video `bm:*`, thống kê ngày `stats`) chỉ lưu cục bộ trên máy trong `chrome.storage.local`, không gửi tới bất kỳ máy chủ nào (tính năng tra từ chỉ mở tab Mazii/Jisho khi bạn bấm nút).
- Bạn có thể xóa từng mục trong trang Sổ tay, hoặc xóa toàn bộ dữ liệu bằng cách gỡ extension.

## Ghi chú kỹ thuật

- Manifest V3, chỉ xin quyền `storage`, chạy trên `dungmori.com/khoa-hoc/*` và `dungmori.com/test-online*`.
- Mọi selector của trang nằm trong object `SEL` ở đầu `content.js`. Khi Dungmori đổi giao diện thì sửa ở đó.
- Ở cửa sổ hẹp hơn 1024 px, mục lục giữ nguyên cách hoạt động gốc của trang.
- Khi bấm một bài trong khối "Bài trong chương", trang có thể hỏi "Bạn muốn chuyển bài?" nếu bài hiện tại chưa xong. Đó là popup của Dungmori.
- Đóng gói file zip phát hành (dùng cho cả Chrome/Brave và Firefox): `git archive --format=zip -o dungmori-plus.zip HEAD`. `.gitattributes` đã loại `dev/`, `tests/`, `docs/` và các file cho lập trình. Lệnh này đóng gói commit cuối (`HEAD`), không gồm thay đổi chưa commit.
