<div dir="rtl">

# یادداشت‌هایی بر الگوریتم BMSSP

در این مخزن، مقالهٔ زیر را می‌خوانیم و تلاش می‌کنیم آن را **درک و نقد** کنیم.
یافته‌ها، توضیحات و نقدهای ما در قالب یک فایل **LaTeX فارسی** نوشته می‌شود.

## مقالهٔ مورد بررسی

- **عنوان:** Implementation and Brief Experimental Analysis of the Duan et al. (2025) Algorithm for Single-Source Shortest Paths
- **نویسندگان:** Lucas Castro, Thailsson Clementino, Rosiane de Freitas
- **پیوند:** [arXiv:2511.03007](https://arxiv.org/abs/2511.03007)

این مقاله پیاده‌سازی و تحلیل تجربی الگوریتم BMSSP از مقالهٔ زیر است:

- Duan و همکاران، *Breaking the Sorting Barrier for Directed Single-Source Shortest Paths* —
  [arXiv:2504.17033](https://arxiv.org/abs/2504.17033)

> فایل PDF مقاله به دلیل محدودیت‌های مجوز (حق نشر) در این مخزن قرار نگرفته است؛ لطفاً آن را از پیوند بالا دریافت کنید.

## محتوای فعلی

تاکنون به این موضوعات پرداخته‌ایم:

1. **اصلاح جدول آستانه:** جدول آستانهٔ مقاله باید دقیق‌تر بیان شود؛ آستانهٔ واقعیِ نسبت ثابت‌ها
   `c2/c1 ≈ 3.5` است. همچنین ردیف `c2/c1 = 3` در مقاله نادرست است
   (`2^27 ≈ 1.34 × 10^8` و نه `10^9`).
2. **چرا پیچیدگی با `n` بیان شده است و نه `m`** (فرض گراف تُنُک).
3. **«اندازهٔ عملی گراف» در واقعیت چیست** و محدودیت‌های فیزیکی آن.
4. **ملاحظات و محدودیت‌های مدل** مقایسهٔ ثابت‌ها.

## فایل‌ها

| فایل | توضیح |
|---|---|
| `bmssp-notes.tex` | متن LaTeX فارسی یادداشت‌ها |
| `bmssp-notes.pdf` | خروجی کامپایل‌شده |

## کامپایل

نیازمندی‌ها:

- یک توزیع TeX مانند [MiKTeX](https://miktex.org/) یا TeX Live
- بستهٔ `xepersian`
- قلم **XB Niloofar** ([دریافت از Font Library](https://fontlibrary.org/en/font/xb-niloofar))

دستور کامپایل (دو بار اجرا شود تا فهرست‌ها و پیوندها درست شوند):

</div>

```bash
xelatex bmssp-notes.tex
```
