# FlipFile – Resize Image to KB (Chrome extension)

A small Chrome extension from [FlipFile](https://flipfile.cc/) that resizes and compresses an image to an
exact file size, or to the photo and signature sizes that online exam and visa forms ask for.
Everything runs in your browser: the image is never uploaded.

## What it does

- **Right-click any image** on a web page → *Resize this image with FlipFile*, or click the toolbar
  button and drop in a file (or paste with Ctrl+V).
- **Any size you need:** under 20, 50, 100 or 200 KB, or your own maximum and minimum KB.
- **Form presets:**
  - SSC photo (3.5 × 4.5 cm, 20–50 KB) and signature (10–20 KB)
  - UPSC photo (20–200 KB) and signature (20–100 KB)
  - NEET passport size photo (10–200 KB)
  - PAN card photo (under 20 KB) and signature (under 10 KB), Protean/NSDL
  - IBPS / SBI left thumb impression (240 × 240 px, 20–50 KB)
  - US passport / visa photo (2 × 2 in, 600 × 600 px, under 240 KB)
- Writes the print resolution (DPI) into the JPG, so the photo prints at the right size.

Forms count a KB as either 1,000 or 1,024 bytes, so the extension aims under *max × 1,000* and over
*min × 1,024* bytes. The file passes either way.

Always check the official notice for your form. For a crop you place yourself, more presets, PDFs and
other formats, use the full tools on [flipfile.cc](https://flipfile.cc/):

- [Exam photo & signature tools](https://flipfile.cc/exam-photo-signature-resizer/)
- [Image MB to KB](https://flipfile.cc/image-mb-to-kb/)
- [2×2 photo maker](https://flipfile.cc/2x2-photo/)
- [Compress PDF](https://flipfile.cc/compress-pdf/)

## Privacy

No data is collected or sent anywhere. The extension asks for one permission, `contextMenus`, for the
right-click item. When you load a right-clicked image, Chrome asks once whether FlipFile may read images
from that website. You can say no and drop the saved file in instead.

Photos never carry a mark. Signatures, thumb impressions and general compressions include a small
FlipFile.cc mark, as on the website's free plan.

## Install from source

1. Download this repository.
2. Open `chrome://extensions`, turn on **Developer mode**.
3. Click **Load unpacked** and choose the folder.

© FlipFile · [flipfile.cc](https://flipfile.cc/)
