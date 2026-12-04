"use client";

import { jsPDF } from "jspdf";
import { EVENT } from "@/lib/event";
import type { PaidSummary } from "@/types";

const PAGE_BG: [number, number, number] = [226, 226, 226];
const INNER_BG: [number, number, number] = [244, 244, 244];
const GRAY: [number, number, number] = [110, 110, 110];
const LIGHT: [number, number, number] = [165, 165, 165];
const BORDER: [number, number, number] = [220, 220, 220];
const DARK: [number, number, number] = [25, 25, 25];

// Poster image: place the file at public/poster.jpg
const POSTER_SRC = "/poster.jpg";

async function toDataURL(src: string): Promise<string> {
  const res = await fetch(src);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function downloadInvoice(data: PaidSummary) {
  const poster = await toDataURL(POSTER_SRC).catch(() => null);

  // ---- Geometry (mm). Page = ticket card + small grey backdrop ----
  const margin = 10;
  const cardW = 130;
  const cardH = 152;
  const cardR = 6;
  const cardX = margin;
  const cardY = margin;
  const cardRight = cardX + cardW;
  const pageW = cardW + margin * 2;
  const pageH = cardH + margin * 2;

  const pdf = new jsPDF({ unit: "mm", format: [pageW, pageH] });

  // Shrinks font size until the text fits maxW (down to minSize)
  const fit = (text: string, maxW: number, start: number, min: number) => {
    let size = start;
    pdf.setFontSize(size);
    while (pdf.getTextWidth(text) > maxW && size > min) {
      size -= 0.5;
      pdf.setFontSize(size);
    }
    return size;
  };

  const total = `Rs.${(data.amount / 100).toFixed(2)}`;
  const qrList: (string | null)[] = data.qrs?.length ? data.qrs : [null];

  qrList.forEach((qr, index) => {
    if (index > 0) pdf.addPage([pageW, pageH]);
    pdf.setLineHeightFactor(1.15);

    // Backdrop
    pdf.setFillColor(...PAGE_BG);
    pdf.rect(0, 0, pageW, pageH, "F");

    // Card shadow + card
    pdf.setFillColor(208, 208, 208);
    pdf.roundedRect(cardX + 0.6, cardY + 1.2, cardW, cardH, cardR, cardR, "F");
    pdf.setFillColor(255, 255, 255);
    pdf.setDrawColor(...BORDER);
    pdf.setLineWidth(0.3);
    pdf.roundedRect(cardX, cardY, cardW, cardH, cardR, cardR, "FD");

    // ================= TOP: poster + event details =================
    const posterX = cardX + 6.4;
    const posterY = cardY + 7.3;
    const posterW = 25.7;
    const posterH = 38.6;

    if (poster) {
      const r = 2.2;
      pdf.setFillColor(225, 225, 225);
      pdf.roundedRect(posterX + 0.6, posterY + 0.6, posterW, posterH, r, r, "F");

      pdf.saveGraphicsState();
      pdf.roundedRect(posterX, posterY, posterW, posterH, r, r, null);
      pdf.clip();
      pdf.discardPath();
      pdf.addImage(poster, "JPEG", posterX, posterY, posterW, posterH);
      pdf.restoreGraphicsState();

      pdf.setDrawColor(190, 160, 70);
      pdf.setLineWidth(0.6);
      pdf.roundedRect(posterX, posterY, posterW, posterH, r, r, "S");
      pdf.setLineWidth(0.3);
    } else {
      pdf.setFillColor(...INNER_BG);
      pdf.setDrawColor(190, 190, 190);
      pdf.roundedRect(posterX, posterY, posterW, posterH, 2.2, 2.2, "FD");
      pdf.setFont("helvetica", "normal");
      pdf.setFontSize(8);
      pdf.setTextColor(...GRAY);
      pdf.text("POSTER", posterX + posterW / 2, posterY + posterH / 2, {
        align: "center",
      });
    }

    const textX = cardX + 38.6;
    const textW = cardW - 38.6 - 11;
    let ty = cardY + 14.2;

    // Title (18pt bold; drops to 14pt if it would need 3+ lines)
    pdf.setFont("helvetica", "bold");
    pdf.setTextColor(...DARK);
    let titleSize = 18;
    pdf.setFontSize(titleSize);
    let titleLines: string[] = pdf.splitTextToSize(EVENT.title, textW);
    if (titleLines.length > 2) {
      titleSize = 14;
      pdf.setFontSize(titleSize);
      titleLines = pdf.splitTextToSize(EVENT.title, textW);
    }
    pdf.text(titleLines, textX, ty);
    ty += (titleLines.length - 1) * titleSize * 0.3528 * 1.15 + 9;

    // Subtitle, date | time, venue (12.5pt gray)
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12.5);
    pdf.setTextColor(...GRAY);
    const detailLines = [
      EVENT.subtitle,
      `${EVENT.date} | ${EVENT.time}`,
      EVENT.venue,
    ].filter(Boolean) as string[];
    detailLines.forEach((line) => {
      const wrapped: string[] = pdf.splitTextToSize(line, textW);
      pdf.text(wrapped, textX, ty);
      ty += (wrapped.length - 1) * 5.4 + 9;
    });

    // Vertical "E-Ticket" label (reads top to bottom)
    pdf.setFontSize(11);
    pdf.setTextColor(...LIGHT);
    pdf.text("E-Ticket", cardRight - 4.7, cardY + 16.7, { angle: 270 });

    // ================= Tear line + notches =================
    const tearY = cardY + 50.6;
    pdf.setFillColor(...PAGE_BG);
    pdf.circle(cardX, tearY, 4.5, "F");
    pdf.circle(cardRight, tearY, 4.5, "F");
    pdf.setDrawColor(195, 195, 195);
    pdf.setLineWidth(0.35);
    pdf.setLineDashPattern([0.8, 1.3], 0);
    pdf.line(cardX + 10, tearY, cardRight - 10, tearY);
    pdf.setLineDashPattern([], 0);

    // ================= MIDDLE: QR box =================
    const boxX = cardX + 3.4;
    const boxY = cardY + 58.8;
    const boxW = cardW - 6.8;
    const boxH = 53.6;
    pdf.setFillColor(...INNER_BG);
    pdf.roundedRect(boxX, boxY, boxW, boxH, 5, 5, "F");

    const tileSize = 39.5;
    const tileX = boxX + 5.1;
    const tileY = boxY + (boxH - tileSize) / 2;
    pdf.setFillColor(255, 255, 255);
    pdf.roundedRect(tileX, tileY, tileSize, tileSize, 2, 2, "F");
    if (qr) {
      pdf.addImage(qr, "PNG", tileX + 3, tileY + 3, tileSize - 6, tileSize - 6);
    }

    // Right side info
    const infoCX = cardX + 88.5;
    const infoW = 72;

    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12.5);
    pdf.setTextColor(...GRAY);
    pdf.text("1 Ticket(s)", infoCX, boxY + 11, { align: "center" });

    // Name (big, shrinks to fit; wraps only as a last resort)
    pdf.setFont("helvetica", "normal");
    pdf.setTextColor(...DARK);
    const nameText = data.fullName.toUpperCase();
    const nameSize = fit(nameText, infoW, 24, 11);
    const nameLines: string[] = pdf.splitTextToSize(nameText, infoW);
    const nameStartY = boxY + (nameLines.length > 1 ? 22 : 25);
    pdf.text(nameLines, infoCX, nameStartY, { align: "center" });
    const nameEndY =
      nameStartY + (nameLines.length - 1) * nameSize * 0.3528 * 1.15;

    // Booking ID (bold, shrinks to fit)
    pdf.setFont("helvetica", "bold");
    const idText = `BOOKING ID: ${data.registrationId}`;
    fit(idText, infoW, 11.5, 7);
    pdf.text(idText, infoCX, nameEndY + 12, { align: "center" });

    // ================= Confirmation note =================
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12);
    pdf.setTextColor(...GRAY);
    pdf.setLineHeightFactor(1.55);
    pdf.text(
      ["A confirmation is sent on e-mail within", "15 minutes of booking."],
      cardX + cardW / 2,
      boxY + boxH + 10.6,
      { align: "center" },
    );
    pdf.setLineHeightFactor(1.15);

    // ================= BOTTOM: total amount =================
    const barY = cardY + 139;
    pdf.setDrawColor(...BORDER);
    pdf.setLineWidth(0.3);
    pdf.line(cardX, barY, cardRight, barY);
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(12);
    pdf.setTextColor(...DARK);
    pdf.text("Total Amount", cardX + 6, barY + 8.6);
    pdf.text(total, cardX + 119.7, barY + 8.6, { align: "right" });
    // chevron
    const chX = cardX + 125.4;
    const chY = barY + 7.4;
    pdf.setDrawColor(70, 70, 70);
    pdf.setLineWidth(0.35);
    pdf.line(chX - 1.6, chY - 0.8, chX, chY + 0.8);
    pdf.line(chX, chY + 0.8, chX + 1.6, chY - 0.8);
  });

  pdf.save(`workshop-ticket-${data.registrationId}.pdf`);
}