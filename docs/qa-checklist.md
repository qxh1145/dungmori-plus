# Checklist QA hồi quy — Dungmori Study Plus

## Cách chạy

1. Chạy test logic thuần (không cần `npm install`):
   ```bash
   node --test
   ```
2. Chạy server fixture cục bộ (chỉ nghe trên `127.0.0.1:8765`):
   ```bash
   node dev/serve.js
   ```
3. Mở trên Chrome:
   - Bài học: `http://127.0.0.1:8765/dev/fixture/lesson.html`
   - Bài tập: `http://127.0.0.1:8765/dev/fixture/exercise.html`
   - (Tùy chọn) Video thật: đặt file mp4 vào `dev/fixture/sample.mp4` (đã nằm trong `.gitignore`).

---

## Bảng smoke hồi quy

| # | Tính năng / Thao tác | Kết quả mong đợi | Nơi kiểm |
|---|---|---|---|
| 1 | Rail bên phải | Hiện `.dmx-rail` ở trạng thái `rail`, hiển thị % tiến độ bài hiện tại | Fixture lesson |
| 2 | `1`–`4` (tới `9`) chọn đáp án | Chọn đúng đáp án tương ứng, có hiệu ứng flash, trang chấm ngay | Fixture exercise |
| 3 | Chấm sai trắc nghiệm | Đáp án đúng tô xanh (`#57D061`/`#95FF99`), đáp án chọn sai tô đỏ (`#FF7C79`/`#FDD3D0`) | Fixture exercise |
| 4 | Khóa phím số sau khi chấm | Nhấn `1`–`4` khi nút đang là `LÀM TIẾP` không đổi đáp án, hiện toast | Fixture exercise |
| 5 | `Enter` làm tiếp | Chuyển sang câu hỏi tiếp theo, không bấm đúp | Fixture exercise |
| 6 | `Space` / `K` phát & dừng | Video phát / dừng, OSD hiện `▶ Phát` / `❚❚ Dừng` | Trang thật (hoặc fixture có mp4) |
| 7 | `J` / `L` tua ±10s | Video tua đúng ±10s, OSD hiện `−10s` / `+10s` | Trang thật (hoặc fixture có mp4) |
| 8 | `←` / `→` tua ±5s | Video tua đúng ±5s, OSD hiện `−5s` / `+5s` | Trang thật (hoặc fixture có mp4) |
| 9 | `R` nghe lại 5s | Video lùi 5s và phát tiếp nếu đang dừng | Trang thật (hoặc fixture có mp4) |
| 10 | `↑` / `↓` âm lượng | Chỉ chạy khi trỏ chuột trên video, OSD hiện % âm lượng | Trang thật (hoặc fixture có mp4) |
| 11 | `Shift + <` / `Shift + >` tốc độ | Đổi tốc độ phát theo bước `rateStep` (0,1x hoặc 0,25x), giới hạn 0,25–3x, nhớ cho bài sau | Trang thật |
| 12 | `M` tắt/bật tiếng | Đổi `muted`, OSD hiện `Tắt tiếng` / `Bật tiếng` | Trang thật |
| 13 | `F` full screen | Bấm nút `.vjs-fullscreen-control` | Trang thật |
| 14 | `T` theater mode + nút trên thanh video | Bật/tắt `html.dmx-theater`, hiện/ẩn khối **Bài trong chương** | Fixture lesson |
| 15 | Đổi bố cục **Bài trong chương** | Nút `⇆ Hàng ngang` / `⇅ Danh sách dọc` hoạt động và nhớ trạng thái | Fixture lesson |
| 16 | Kéo giãn video | Tay nắm `.dmx-vhandle` kéo đổi rộng (Shift: tự do), double-click về mặc định | Fixture lesson / Trang thật |
| 17 | `B` xoay 3 trạng thái mục lục | Xoay `expanded` → `rail` → `hidden` → `expanded` | Fixture lesson |
| 18 | Kéo rộng mục lục | Tay nắm `.dmx-toc-handle` đổi `--dmx-toc-w`, double-click về mặc định | Fixture lesson |
| 19 | Nút "Ẩn" trong mục lục | Thu mục lục về `rail` thay vì ẩn hẳn | Fixture lesson |
| 20 | `/` tìm bài học | Mở rộng mục lục và focus vào ô input tìm bài | Fixture lesson |
| 21 | `Z` chế độ tập trung & `Esc` | Ẩn header và mục lục (`html.dmx-focus`), `Esc` hoặc `Z` thoát | Fixture lesson |
| 22 | `Shift + D` đổi giao diện | Xoay `light` → `dark` → `system` | Fixture lesson |
| 23 | `Shift + P` đổi 3 bộ màu tối | Xoay `forest` → `graphite` → `sepia` (tự bật dark nếu đang sáng) | Fixture lesson |
| 24 | `?` bảng phím tắt | Mở hộp `.dmx-help`, `Esc` hoặc `?` để đóng | Fixture lesson |
| 25 | Popup cài đặt | Từng công tắc (`quizKeys`, `videoKeys`, `tocDock`, `hints`, `theater`), select `theme`, 3 radio `palette`, nút "Đặt lại" áp dụng ngay | Trang thật |
| 26 | Đồng bộ cài đặt (`storage.sync`) | Đổi giao diện/bộ màu/tốc độ → thấy ở `chrome.storage.sync`; `theater`, `tocMode`, `tocWidth`, `videoSize` chỉ nằm ở `local`; `local.migratedSync === 1` | Trang thật (DevTools) |
| 27 | Fallback `localStorage` ở fixture | Đổi theme/palette trên fixture, tải lại trang vẫn giữ giá trị (`dmx:*`) | Fixture lesson |
| 28 | Lõi mở rộng (`?extra=probe`) | `Shift+Q` toast `probe`, bảng `?` có dòng probe, lỗi `ensure` chỉ cảnh báo 1 lần `[DMX] probe`, `lesson:change` phát 1 lần khi bấm bài khác | Fixture lesson (`?extra=probe`) |
| 29 | Overlay + Esc & Caps Lock | Đang focus có overlay mở: Esc đầu đóng overlay, Esc sau thoát focus; Caps Lock + `d` không đổi theme | Fixture lesson (`?extra=probe`) |
| 30 | Tối ưu MutationObserver & cờ bẩn | Khi video cập nhật progress bar liên tục: `ensureUI` ≤ 1 lần/giây; gỡ và tạo lại `.vjs-control-bar` vẫn chèn lại nút theater; đổi % trong mục lục vẫn cập nhật khối **Bài trong chương** | Fixture lesson / Trang thật |
| 31 | Kiểm tra selector (`__dmx.health()`) | Bài có video trả 0 lỗi; xóa `#my-video` → thiếu `Trình phát video` (`level: 'error'`); xóa `#video-wrapper` → chỉ `info` "Bài này không có video" | Fixture lesson / Trang thật |
| 32 | Popup theo nhóm & dải trạng thái | Popup chia nhóm Trạng thái / Học tập / Video / Giao diện, cao ≤ 600 px; mở ở tab ngoài Dungmori không báo lỗi console | Trang thật / Fixture |
| 33 | `0–9` tua theo % video | Tab Bài học: `5` tới 50% (OSD `50%`), `0` về đầu, numpad chạy giống hàng phím số; không chạy ở tab Bài tập, ô nhập `/` hoặc khi tắt `videoKeys` | Trang thật (hoặc fixture có mp4) |
| 34 | `I` bật/tắt Picture-in-Picture | Tab Bài học: `I` mở PiP, `I` lần nữa đóng PiP và video phát tiếp; giữ phím `I` không bật/tắt liên tục; tắt `videoKeys` thì không tác dụng | Trang thật (hoặc fixture có mp4) |
| 35 | `N` / `Shift + N` chuyển bài | Bài giữa chương chuyển đúng bài đích kèm toast tên bài (kể cả khi mục lục ẩn); ở bài đầu/cuối hiện `"Hết chương — mở mục lục (B) để chọn chương tiếp"`; giữ phím chỉ chuyển 1 bài; đang gõ trong ô nhập thì gõ chữ bình thường | Fixture lesson / Trang thật |
| 36 | Tốc độ phát trong popup & bước `0,1x` | Chọn `0,8x` trong popup áp dụng ngay và nhớ cho bài sau; bước `0,1x` cho `1,1x`, `1,2x` (không lẻ float); đổi tốc độ từ Video.js → mở popup thấy giá trị mới (kể cả giá trị ngoài danh sách như `2,25x`); không ghi storage lặp | Trang thật |
| 37 | `Shift + F` & công tắc ẩn furigana | Mọi `<rt>` trong `#application` ẩn nhưng kanji không xê dịch dòng; rê chuột hiện furigana của riêng từ đó; nhớ sau khi tải lại và áp dụng cả tab Bài tập; `F` không Shift vẫn là full screen; đọc rõ ở chế độ sáng và cả 3 bộ màu tối | Fixture lesson & exercise / Trang thật |
| 38 | `A` lặp A–B (3 bước) & vạch tiến trình | Nhấn `A` tại 0:10 rồi 0:15 → lặp đúng đoạn, OSD `Lặp 0:10 – 0:15`, vạch hiện đúng trên `.vjs-progress-holder` (cả theater & kéo giãn); nhấn `< 0,5s` báo lỗi giữ chờ B; nhấn lần 3 tắt và xóa vạch | Trang thật (hoặc fixture có mp4) |
| 39 | Nghỉ giữa lần lặp (`loopGap`) & dự phòng | `loopGap = 2` dừng ~2s rồi phát lại từ A; nhấn `Space` trong lúc chờ không tự phát lại; chuyển bài hoặc tua quá B xử lý đúng; chuyển tab ẩn hoặc bật PiP vẫn lặp | Trang thật (hoặc fixture có mp4) |
| 40 | Tra từ nhanh (`Mazii` / `Jisho`) | Bôi đen `日本語` hiện bong bóng, bỏ furigana `<rt>`, không hiện với chữ Việt/>30 ký tự/ô nhập/UI `dmx-`; Esc trong focus mode chỉ đóng bong bóng; chỉ bôi đen không tạo request mạng; đọc rõ ở 3 bộ màu tối | Fixture lesson / Trang thật |
| 41 | `R` nghe lại audio câu hỏi | Tab Bài tập câu nghe: `R` phát lại audio (toast `↺ Nghe lại`), gợi ý có `R: nghe lại`; câu không có audio báo `"Câu này không có audio"` và không phát video; tab Bài học `R` vẫn tua lùi 5s | Trang thật |
| 42 | `Enter` câu điền từ | Vào câu tự focus ô trống đầu; gõ + `Enter` sang ô trống kế (vòng về ô trống ở giữa nếu còn); đủ ô + `Enter` chấm; chấm xong + `Enter` sang câu kế; Enter khi đang chốt IME không chuyển ô; bấm đúp chỉ tính 1 lần | Fixture exercise / Trang thật |
| 43 | Ghi lại câu làm sai (`nb:*`) | Chọn sai lưu đúng 1 khóa `nb:` (lưu dạng `日本[にほん]`), sai lại tăng `wrongCount` lên 2; chọn đúng không ghi; mỗi câu chỉ phát 1 `quiz:graded`; popup hiện đúng số câu chưa thuộc; `storage.sync` không chứa `nb:` | Fixture exercise / Trang thật |
| 44 | Trang Sổ tay & xuất CSV Anki | Nút **Mở Sổ tay** mở `dashboard.html#notebook`; lọc/tìm kiếm/đã thuộc/xóa + hoàn tác hoạt động; chuỗi `<img src=x onerror=alert(1)>` hiển thị như chữ thuần; CSV nhập được vào Anki ≥ 2.1.54 Basic không trùng GUID | Trang extension / Fixture |
| 45 | Mốc video (`Shift + B`) & tab Mốc video | `Shift + B` dừng video, nhập ghi chú + Enter lưu (vạch trên thanh tiến trình + danh sách dưới video + phát tiếp); Esc không lưu; mở link `#dmx-t=` từ Sổ tay tua đúng và xóa hash; `B` không Shift vẫn xoay mục lục | Trang thật & Sổ tay |
| 46 | Thời gian học, chuỗi ngày & tab Thống kê | Xem video không chạm chuột vẫn cộng thời gian; chuyển sang app khác khi video dừng không cộng; làm câu hỏi tăng `q`/`w`; tắt `statsEnabled` ngừng ghi; popup & `#stats` khớp `local.stats` | Trang thật & Sổ tay |
| 47 | Pomodoro (`Shift + Z`) & đồng bộ đa tab | `Shift + Z` hiện chip đếm lùi giữ qua reload; bấm chip tạm dừng/tiếp tục; 2 tab chỉ 1 tab báo hết giờ; tab ẩn thêm `⏰ `; video tự dừng khi hết học và không tự phát lại sau nghỉ | Trang thật |
| 48 | Pomodoro gắn tập trung & overlay nghỉ | Bật `pomoWithFocus`: `Z` vào focus tự bắt đầu phiên, thoát focus không dừng phiên; Esc chỉ đóng overlay nghỉ; chip không che nút kiểm tra hay popup giải thích | Trang thật / Fixture |
| 49 | Câu sắp xếp (`1–9`, `⌫`, `Enter`) | Hiện số `1–n` trên mảnh còn trong kho; `3` chọn mảnh 3 và đánh số lại; `Backspace` trả mảnh cuối; `Enter` chấm và sang câu kế; chấm xong khóa phím; chữ trong Sổ tay không dính số phím; đọc rõ ở 3 bộ màu tối | Fixture exercise / Trang thật |
| 50 | Xuất / nhập sao lưu (`#data`) | Bỏ chọn Thống kê thì JSON không có `stats`; nhập 2 lần không trùng câu sai/mốc/thống kê; file sai kiểu (`"theme": 5`) bỏ qua khóa lỗi và liệt kê rõ; file không phải JSON báo `"File không hợp lệ"` | Sổ tay |
| 51 | Trang thi thử (`.examApp` / `/test-online`) | `1–4` chọn đáp án câu hiện tại; `Enter` và mọi phím không bao giờ nộp bài; dark mode, `Z`, `?` hoạt động; theater/mục lục không can thiệp bố cục; `__dmx.health()` trả `context: 'mock-test'` | Trang thật |
| 52 | Phím `?` xem giải thích câu hỏi | Tab Bài tập chưa trả lời nhấn `?` báo `"Trả lời câu hỏi trước để xem giải thích"`; đã chấm nhấn `?` mở/đóng `#explanationPopup`; nhấn `Esc` đóng giải thích trước khi thoát chế độ tập trung; tab Bài học nhấn `?` vẫn mở bảng phím tắt | Fixture exercise / Trang thật |

---

## Firefox

1. Mở `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on…** → chọn `dungmori-plus.zip` hoặc `manifest.json` (Firefox 142 trở lên, máy tính).
2. Chạy lại bảng smoke hồi quy ở trên.
3. Kiểm tra thêm:

| # | Tính năng / Thao tác | Kết quả mong đợi |
|---|---|---|
| F1 | Đổi một cài đặt trong popup rồi đóng popup ngay, mở lại | Cài đặt vẫn giữ giá trị mới |
| F2 | Phím `I` | Bật/tắt Picture-in-Picture; nếu bản Firefox không có API thì hiện thông báo |
| F3 | Phím `/` | Focus ô tìm bài học, không mở Quick Find của Firefox |
| F4 | Popup | Hiển thị đầy đủ và cuộn được |
| F5 | Sổ tay: xuất CSV và JSON | Cả hai file tải về được |
