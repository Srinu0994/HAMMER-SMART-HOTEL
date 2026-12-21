import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { src } from "./ui";
async function photograph(doc, id, w, h) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = src(id);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = w * 2;
  canvas.height = h * 2;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#faf7ef";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const pad = Math.round(Math.min(canvas.width, canvas.height) * 0.04);
  const ratio = Math.min(
    (canvas.width - pad * 2) / image.width,
    (canvas.height - pad * 2) / image.height,
  );
  ctx.drawImage(
    image,
    (canvas.width - image.width * ratio) / 2,
    (canvas.height - image.height * ratio) / 2,
    image.width * ratio,
    image.height * ratio,
  );
  return doc.embedJpg(canvas.toDataURL("image/jpeg", 0.92));
}
export async function makePDF(list) {
  const doc = await PDFDocument.create();
  doc.setTitle("Your days by the bay");
  doc.setAuthor("HAMMER · Smart Coastal Hotel");
  const roman = await doc.embedFont(StandardFonts.TimesRoman),
    italic = await doc.embedFont(StandardFonts.TimesRomanItalic),
    sans = await doc.embedFont(StandardFonts.Helvetica);
  const ink = rgb(0.1, 0.23, 0.22),
    pale = rgb(0.98, 0.97, 0.93);
  const hero = await photograph(doc, "cover", 519, 152);
  for (let j = 0; j < list.length; j += 5) {
    const page = doc.addPage([595, 842]);
    const text = (str, x, y, size, font = sans) =>
      page.drawText(str, { x, y, size, font, color: ink });
    page.drawRectangle({ width: 595, height: 842, color: pale });
    text("H A M M E R    /    L I G U R I A N   C O A S T", 38, 798, 9);
    text(1 + j / 5 + "   /   " + Math.ceil(list.length / 5), 524, 798, 10);
    text("Your days by the bay", 38, 739, 42, italic);
    page.drawImage(hero, { x: 38, y: 565, width: 519, height: 152 });
    for (const [i, item] of list.slice(j, j + 5).entries()) {
      const y = 479 - i * 91;
      const photo = await photograph(doc, item.pic, 96, 64);
      page.drawImage(photo, { x: 38, y, width: 96, height: 64 });
      text(
        item.group === "Stay"
          ? "CHOSEN ROOM"
          : "DAY " + item.day + "     /     " + item.group.toUpperCase(),
        154,
        y + 53,
        9,
      );
      text(item.title, 154, y + 27, 21, roman);
      text(item.line, 154, y + 7, 11);
    }
    page.drawLine({
      start: { x: 38, y: 85 },
      end: { x: 557, y: 85 },
      color: ink,
      thickness: 0.5,
    });
    text("Santa Margherita Ligure", 38, 57, 17, italic);
    text("Personal notebook only · No rooms reserved", 350, 58, 10);
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([await doc.save()], { type: "application/pdf" }),
  );
  link.download = "Your days by the bay.pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
