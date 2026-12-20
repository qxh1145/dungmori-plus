# Ghi chú khảo sát DOM Dungmori (DMX-01)

> **Ngày khảo sát:** 2026-12-20 · **Công cụ:** Google Chrome đang đăng nhập trên máy (CDP) + đọc template/logic từ `lesson-new.js` & `test_online.js`
> **Đã làm sạch:** Đã xóa tên, email, avatar, ID người dùng, token, URL có chữ ký và thay nội dung bài học thật bằng `[JP]`, `[TEXT]`, `[URL]`.

Ký hiệu kết luận: **✅** đúng giả định · **⚠️** khác giả định (xem mô tả) · **❌** không có.

---

## Q1 — Chuyển bài: toàn trang hay SPA?

- **Kết luận:** ⚠️ **Tải lại toàn trang** (full page reload), không phải SPA.
- **Bằng chứng:**
  - Trên trang `/khoa-hoc/so-cap-n5/lesson/<id>-<slug>`, đặt `window.__probe = 1`, bấm `.lesson` đầu tiên trong `#container-list-course`, xác nhận nút `.btn-confirm-leave` trong `#modal-confirm-leave`.
  - Sau khi chuyển sang `/khoa-hoc/so-cap-n5/lesson/<other-id>-<slug>`, `window.__probe === null`.
  - Trong `lesson-new.js` (`goToNextLesson`, `nextLesson`), chuyển bài dùng `window.location.href = url`.

---

## Q2 — Định danh bài học

- **Kết luận:** ✅ `location.pathname` theo dạng `/khoa-hoc/<course-slug>/lesson/<lessonId>-<slug>`.
- **Chi tiết:** Query string tùy chọn (`?tab_active=tabExercise`, `?note=1`) không đổi định danh bài. Tải lại cùng bài giữ nguyên pathname.
- **Selector/biểu thức đề xuất:** `location.pathname.replace(/\/+$/, '')`.

---

## Q3 — Mục lục (`#container-list-course`)

- **Kết luận:** ⚠️ Chỉ chứa **chương hiện tại**, không chứa toàn bộ khóa học.
- **Selector đã kiểm:**
  - `#container-list-course`: `1`
  - `#container-list-course .group-list`: `13` (đều thuộc chương đang mở)
  - `#container-list-course .lesson`: `32`
  - `#current-lesson`: `1` (nằm ở vị trí index `7` trong danh sách `.lesson`)
- **Thứ tự:** Thứ tự DOM khớp đúng thứ tự học trong chương.
- **HTML rút gọn:**
```html
<div id="container-list-course">
  <div class="p-4 relative z-50 menu-content">
    <button class="flex-none flex items-center justify-between ...">Ẩn</button>
    <!-- ô tìm kiếm bài học -->
  </div>
  <div class="overflow-y-auto">
    <div class="group-list">
      <div><!-- tiêu đề nhóm --></div>
      <div id="" class="lesson my-2 py-2 cursor-pointer ...">
        <span class="name-lesson">[TEXT]</span>
      </div>
      <div id="current-lesson" class="lesson my-2 py-2 cursor-pointer ...">
        <span class="name-lesson">[TEXT]</span>
      </div>
    </div>
  </div>
</div>
```

---

## Q4 — Câu trắc nghiệm

- **Kết luận:** ✅ Khớp giả định (đối chiếu `content.css:434-439`).
- **Selector đã kiểm (trên bài khảo sát):**
  - `.wrap-question`: `9` (5 câu điền từ + 4 câu trắc nghiệm; câu không active có class `hidden`)
  - `#checkButton`: `1`
  - Trong mỗi câu trắc nghiệm: `input[type="radio"].hidden` + `span.span-option` bên trong `label.block`.
- **Dấu hiệu trạng thái:**
  - Chưa chọn: `span-option-default span-option ... bg-white border-[#F4F5FA]`
  - Đã chọn (chưa chấm, gặp ở câu có audio đáp án): thêm `border-[#B2EEFA]` (vì `autoCheckAnswer` bỏ qua khi `checkAnswerAudio` trả `1|2|3`)
  - Sau khi chấm (`checkAnswerMultiChoice`):
    - Đáp án đúng (`data-result="1"`): bỏ `border-[#F4F5FA]`/`border-[#B2EEFA]`, thêm `border-[#57D061] text-black bg-[#95FF99]`
    - Đáp án đã chọn sai (`input:checked` + `data-result="0"`): thêm `border-[#FF7C79] text-black bg-[#FDD3D0]`
  - Câu cuối cùng đổi `statusAnswer` sang `"end"` thay vì `"next"`.
- **HTML rút gọn:**
```html
<div id="wrap-question-[ID]" data-id="[ID]" class="wrap-question relative z-[1]">
  <div class="content-question mt-6 mb-15 ...">
    <p><ruby>[JP]<rt>[JP]</rt></ruby>[JP]</p>
  </div>
  <div id="options" class="grid grid-cols-2 gap-4 ...">
    <label class="block">
      <input id="[AID]" type="radio" data-result="0" name="answer-[ID]" class="hidden">
      <span id="span-option-[AID]" data-question="[ID]" data-answer="[AID]" data-result="0"
            class="span-option-default span-option p-4 bg-white border-[#F4F5FA] border-[4px] rounded-full cursor-pointer flex items-center text-[#07403F]">
        <span class="text-bold text-[16px]">1.</span>
        <span class="ml-2 text-black font-normal text-[16px]"><p>[JP]<ruby>[JP]<rt>[JP]</rt></ruby></p></span>
      </span>
    </label>
  </div>
</div>
```

---

## Q5 — Câu điền từ (`.missingWord`)

- **Kết luận:** ⚠️ Cấu trúc khớp, **nhưng** trang gốc (`lesson-new.js`) đã có sẵn `handleExerciseHotkey` bắt `Enter`/`Space` để bấm `#checkButton`.
- **Selector đã kiểm:**
  - `.fill-in-question-box`: có trong câu điền từ
  - `input.missingWord[type="text"][data-id][data-index][data-result]`: `1` ô/câu ở bài khảo sát (hỗ trợ nhiều ô cùng `data-id`)
- **Hành vi chấm (`checkInput`, `checkAnswerFillIn`):**
  - `#checkButton` bật (`disabled = false`) khi **tất cả** `input[data-id]` trong câu không rỗng.
  - Khi chấm: `disableInput = true`, xóa `bg-[#D9D9D9]`, gán inline style:
    - Đúng: `border: 3px solid #57D061; background: #95FF99`
    - Sai: `border: 3px solid #FF7C79; background: #FDD3D0`
  - Lúc xem lại bài: dùng class Tailwind `border-[3px] border-[#57D061] bg-[#95FF99]` / `border-[3px] border-[#FF7C79] bg-[#FDD3D0]`.
  - Đáp án đúng nằm trực tiếp trong thuộc tính `data-result` của từng input.
- **HTML rút gọn:**
```html
<div id="wrap-question-[ID]" data-id="[ID]" class="wrap-question relative z-[1]">
  <div class="fill-in-question-box grid ... bg-white rounded-3xl shadow-lg p-6 mx-auto">
    <div class="justify-self-start w-full"><div>[TEXT]</div></div>
    <div class="el-divider el-divider--horizontal"></div>
    <div class="justify-self-center text-2xl font-bold inline flex-wrap items-baseline">
      <div class="my-2 ml-[6px] missing-word-wrap"><p><ruby>[JP]<rt>[JP]</rt></ruby>[JP]</p></div>
      <span class="ml-[6px] my-2">
        <input type="text" autocomplete="off" id="missingWord-1-[ID]" data-id="[ID]"
               data-index="1" data-result="[JP]"
               class="missingWord missingWord-[ID] outline-none min-w-[73px] rounded-[12px] bg-[#D9D9D9] text-center h-12 font-bold text-[24px]">
      </span>
      <div class="my-2 ml-[6px] missing-word-wrap"><p>。</p></div>
    </div>
  </div>
</div>
```

---

## Q6 — Câu sắp xếp (Sentence Jumble)

- **Kết luận:** ✅ Có cấu trúc DOM ổn định (`TYPE_LESSON.SENTENCE_JUMBLE`), xác nhận từ template trang và `lesson-new.js` (bài khảo sát hiện tại không có câu sắp xếp nên số lượng khớp live = `0`).
- **Selector đề xuất:**
  - Mảnh trong kho: `.sentence-jumble-item[data-uuid]` (còn dùng được: `bg-[#F5F5F5] text-black`; đã chọn: thêm `bg-[#D9D9D9] border-[#D9D9D9] text-[#D9D9D9] select-none`, `<p>` bên trong `opacity: 0`)
  - Vùng đã xếp: `.wrapper-user-result[data-id]`
  - Mảnh đã xếp: `.sentence-jumble-item-result[data-uuid]` (bấm để gọi `removeWordSentenceJumble(uuid)`; kéo thả chỉ kích hoạt sau khi di chuyển ≥ 6px)
- **Dấu hiệu chấm (`checkAnswerSentenceJumble`):**
  - Đúng: bỏ `bg-[#F5F5F5]`, thêm `bg-[#95FF99] border-[#57D061]`
  - Sai hoặc thiếu: thêm `bg-[#FDD3D0] border-[#FF7C79]`
- **HTML rút gọn (từ template trang):**
```html
<div class="wrapper-user-result flex justify-center flex-wrap" data-id="[ID]">
  <div data-uuid="[UUID]"
       class="sentence-jumble-item-result border-[3px] rounded-[12px] m-2 p-3 text-2xl cursor-pointer select-none">
    <p>[JP]</p>
  </div>
</div>
<!-- Kho mảnh chưa xếp -->
<div data-uuid="[UUID]" class="sentence-jumble-item bg-[#F5F5F5] text-black ...">
  <p>[JP]</p>
</div>
```

---

## Q7 — Câu nghe (Audio trong bài tập)

- **Kết luận:** ⚠️ **Khác giả định!** Câu hỏi nghe trong `.wrap-question` **không dùng thẻ `<audio>`**.
- **Chi tiết (bằng chứng từ template trang + `lesson-new.js`):**
  - Thẻ `<audio>` duy nhất trên DOM là `<audio id="audio" src="" autoplay>` (số lượng khớp toàn trang: `1`), nằm trong `#explanationPopup` và được phát qua nút `#buttonAudio.buttonAudio`.
  - Audio câu hỏi/đáp án được phát bằng **SVG bấm được** gọi Vue `@click="toggleMp3(questionId, 'question')"` (dùng `new Audio(...)` trong bộ nhớ `audioInstances`, hoặc WaveSurfer cho câu nói/speaking).
  - Trong `#tabExercise` của bài khảo sát: `audio` khớp `0`.
- **HTML rút gọn (từ template trang):**
```html
<div class="flex">
  <svg @click="toggleMp3([QID], 'question')" class="cursor-pointer" width="48" height="48" viewBox="0 0 48 48">
    <path d="..."></path>
  </svg>
</div>
<!-- Audio giải thích trong #explanationPopup -->
<button data-id="audio" id="buttonAudio" class="buttonAudio text-blue-600 focus:outline-none">
  <svg width="40" height="40" viewBox="0 0 40 40"><path d="..."></path></svg>
</button>
<audio id="audio" src="" autoplay></audio>
```

---

## Q8 — Furigana

- **Kết luận:** ✅ Dùng chuẩn `<ruby><rt></rt></ruby>`.
- **Selector đã kiểm:**
  - `#lesson-main ruby`: `35`
  - `#lesson-main rt`: `35`
  - Regex furigana dạng ngoặc `漢字(かんじ)` / `漢字（かんじ）`: `0`
- **HTML mẫu:** `<ruby>[JP]<rt>[JP]</rt></ruby>`.

---

## Q9 — Video player

- **Kết luận:** ✅ Đủ điều kiện triển khai tua % và Picture-in-Picture.
- **Số liệu:**
  - `videojs.VERSION`: `"8.16.1"`
  - `#video-wrapper`: `1`
  - `#my-video`: `1`
  - `#my-video_html5_api, #my-video video`: `1`
  - `video.disablePictureInPicture`: `false` (không có thuộc tính `disablepictureinpicture`)
  - `#my-video .vjs-picture-in-picture-control`: `0` (chưa có nút PiP sẵn)
  - `#my-video .vjs-control-bar`: `1`
  - `#my-video .vjs-progress-holder`: `1`
- **HTML rút gọn:**
```html
<div class="vjs-control-bar" dir="ltr">
  <button class="vjs-play-control vjs-control vjs-button" type="button"></button>
  <button class="vjs-seek-button skip-back skip-10 vjs-control vjs-button" type="button"></button>
  <button class="vjs-seek-button skip-forward skip-10 vjs-control vjs-button" type="button"></button>
  <div class="vjs-progress-control vjs-control">
    <div tabindex="0" class="vjs-progress-holder vjs-slider vjs-slider-horizontal" role="slider">
      <div class="vjs-load-progress"><div data-start="0" data-end="10"></div></div>
      <div class="vjs-mouse-display"><div class="vjs-time-tooltip"></div></div>
      <div class="vjs-play-progress vjs-slider-bar"><div class="vjs-time-tooltip"></div></div>
    </div>
  </div>
  <div class="vjs-volume-panel vjs-control vjs-volume-panel-horizontal">...</div>
</div>
```

---

## Q10 — Các popup / modal của trang

- **Kết luận:** ✅ Đã xác định đầy đủ selector.
  - **Chuyển bài / rời trang:** `#modal-confirm-leave` (`.confirm-leave__title`, `.btn-confirm-leave` "Chuyển", nút "Ở lại") và `#modal-confirm-leave-exam`.
  - **Giải thích đáp án:** `#popupOverlay` + `#explanationPopup` (`#iconResultExplanationPopup`, `#textResultExplanationPopup`, `#btn-toggle-explanationPopup-full-screen`, `#buttonAudio`, `<audio id="audio">`, `#content_explain`).
  - **Cảnh báo không tương tác:** `#popupOverlayNotAction` + `#notActionPopup` ("Thoát", "Làm tiếp").
  - **Hoàn thành / thành tích:** `#modalDoneProgressGroup`, `#modalAchievement`.
- **HTML rút gọn (`#modal-confirm-leave`):**
```html
<div id="modal-confirm-leave" role="dialog" tabindex="-1" data-url="" class="modal fade in">
  <div class="modal-dialog">
    <div class="modal-content !rounded-3xl">
      <div class="bg-[#FFF193] flex items-center px-4 py-3 rounded-t-3xl">
        <div class="confirm-leave__title">Bạn muốn chuyển bài?</div>
      </div>
      <div class="px-4">
        <span id="span_text_exercise">[TEXT]</span>
        <button class="btn-confirm-leave">Chuyển</button>
        <button>Ở lại</button>
      </div>
    </div>
  </div>
</div>
```

---

## Q11 — Bài không có video

- **Kết luận:** ⚠️ Khác nhau tùy loại bài:
  - Bài thường không có video (trong `#lesson-main`): chỉ thiếu `#video-wrapper`.
  - Bài kiểm tra/thi trong khóa (ví dụ `/khoa-hoc/so-cap-n5/lesson/<id>-test-tong-hop-...`): vẫn nằm trong `/khoa-hoc/*/lesson/*` và có `#application` (`1`), `#container-list-course` (`1`), nhưng **không có** `#lesson-main` (`0`), `#tabLesson` (`0`), `#tabExercise` (`0`), `#video-wrapper` (`0`), `#my-video` (`0`). Thay vào đó render `.examApp`.

---

## Q12 — Trang thi thử / JLPT

- **Kết luận:** ⚠️ Tồn tại 2 khu vực, **không** dùng `input[type="radio"]`:
  - **Thi thử trong khóa học** (`/khoa-hoc/*/lesson/*` với `lesson.type === 'exam' | 'last_exam'`): render bằng `.examApp` (`hasRadio: false`, `hasSelectAnswer: true`). Nút gồm "Bắt đầu", "Tiếp tục", "Phần thi tiếp theo", "Bài tiếp theo >", "Nộp bài". Đã khớp pattern `/khoa-hoc/*` của manifest nhưng thiếu `#lesson-main`.
  - **Test online nhóm học** (`https://dungmori.com/test-online`): `#test-online-home`, script `test_online.js` gọi các route `/test-online/get-schedule`, `/test-online/get-groups`, `/test-online/get-ranking`, `/test-online/get-history`.
- **Cần lưu ý trước DMX-23:** Mở một đề `.examApp` đang làm (sau khi bấm "Bắt đầu") để ghi lại selector chính xác của câu hỏi/đáp án/nút chuyển câu.

---

## Q13 — Tra từ Mazii / Jisho

- **Kết luận:** ✅ Cả 2 URL hoạt động tốt trên Chrome:
  - `https://mazii.net/vi-VN/search/word/javi/%E6%97%A5%E6%9C%AC%E8%AA%9E` → title `日本語 là gì? Cách đọc, phiên âm & nghĩa của từ 日本語` (hiển thị đúng kết quả).
  - `https://jisho.org/search/%E6%97%A5%E6%9C%AC%E8%AA%9E` → title `日本語 - Jisho.org` (hiển thị đúng kết quả).

---

## Ảnh hưởng tới plan

| Story | Trạng thái sau khảo sát | Điều chỉnh cần làm trong plan |
|---|---|---|
| DMX-03 (Fixture) | ✅ Đủ dữ liệu | Dựng fixture theo HTML Q3–Q6, Q8–Q10; mô phỏng chuyển bài cập nhật `location.pathname` |
| DMX-05 (`lessonKey`) | ✅ Đã xác nhận | Dùng `location.pathname.replace(/\/+$/, '')` (Q1–Q2) |
| DMX-08 (Tua %, PiP) | ✅ Đã xác nhận | `disablePictureInPicture === false`, không có nút PiP sẵn (Q9) |
| DMX-09 (`N`/`Shift+N`) | ⚠️ Q3 chỉ chứa chương hiện tại | Dùng toast `"Hết chương — mở mục lục (B) để chọn chương tiếp"` ở bài cuối chương |
| DMX-11 (Furigana) | ✅ Đã xác nhận | Chỉ `<ruby><rt>`, không có furigana ngoặc (Q8) |
| DMX-13 (Tra từ) | ✅ Đã xác nhận | Giữ nguyên URL Mazii/Jisho (Q13) |
| DMX-14 (Audio bài tập) | ⚠️ Q7 khác giả định | Câu nghe dùng `<svg @click="toggleMp3(...)">` thay vì `<audio>`; cần fallback `<audio>` trước rồi mới tới nút SVG (chú ý hành vi toggle phát/dừng) |
| DMX-15 (Điền từ) | ⚠️ Q5 có hotkey gốc | Trang có `handleExerciseHotkey` trên `Enter`; capture listener phải chặn lan truyền để không chấm/chuyển câu hai lần |
| DMX-16 (Ghi câu sai) | ⚠️ Q4–Q6 chi tiết hơn | Ghi rõ dấu hiệu đúng/sai cho cả MC (`data-result`/class), điền từ (`data-result`/inline style), sắp xếp (`.sentence-jumble-item-result`), và trạng thái cuối quiz (`statusAnswer === "end"`) |
| DMX-21 (Câu sắp xếp) | ✅ Xác nhận ổn định | Dùng `.sentence-jumble-item[data-uuid]`, `.wrapper-user-result[data-id]`, `.sentence-jumble-item-result[data-uuid]` (Q6) |
| DMX-23 (Thi thử) | ⚠️ Q12 không dùng radio | `.examApp` trong `/khoa-hoc/*/lesson/*` dùng `selectAnswer` thay vì radio; khảo sát DOM đang làm bài trước khi code DMX-23 |
