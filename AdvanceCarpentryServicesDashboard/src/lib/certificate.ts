import { jsPDF } from "jspdf";

import { LETTERHEAD_LOGO } from "./letterheadLogo";

// The two certificates Advance Carpentry Services issues, laid out like the
// Word versions in the Certificates folder. Signature is left blank to sign.
export type CertificateOptions =
  | {
      kind: "compliance";
      address: string;
      date: string; // YYYY-MM-DD
      // "timber framing" or "wall and roof timber framing".
      works: string;
      // The void-cracking sentence some builders ask for.
      voidClause: boolean;
    }
  | {
      kind: "framing";
      address: string;
      date: string;
      applicationNo: string;
    };

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const ordinal = (day: number) =>
  day >= 11 && day <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[day % 10] ?? "th";

const parts = (iso: string) => iso.split("-").map(Number) as [number, number, number];

export const certificateFileName = (o: CertificateOptions) =>
  `${o.kind === "compliance" ? "Timber Compliance Certificate" : "Framing Certificate"} - ${o.address}`
    .replace(/[\\/:*?"<>|]+/g, "")
    .trim();

type Run = { text: string; bold?: boolean; sup?: boolean };

// Draws pieces of text one after another on a line (some bold, some raised).
function runs(pdf: jsPDF, x: number, y: number, pieces: Run[], size: number) {
  for (const piece of pieces) {
    pdf.setFont("helvetica", piece.bold ? "bold" : "normal");
    pdf.setFontSize(piece.sup ? size * 0.6 : size);
    pdf.text(piece.text, x, piece.sup ? y - size * 0.35 : y);
    x += pdf.getTextWidth(piece.text);
  }

  pdf.setFont("helvetica", "normal").setFontSize(size);
}

function compliance(pdf: jsPDF, o: Extract<CertificateOptions, { kind: "compliance" }>) {
  const margin = 72;
  const wrap = pdf.internal.pageSize.getWidth() - margin * 2;
  const [year, month, day] = parts(o.date);
  let y = 300;

  pdf.addImage(LETTERHEAD_LOGO, "PNG", 108, 40, 360, 72);
  pdf.setFont("helvetica", "normal").setFontSize(12);

  const intro = pdf.splitTextToSize(
    `I, ANDREW DAHER of ADVANCE CARPENTRY SERVICES ACN: 12 166 309 851 confirm that the ${o.works} works installed at ${o.address}, has been completed in accordance with:-`,
    wrap,
  );

  pdf.text(intro, margin, y);
  y += intro.length * 16 + 10;

  for (const item of [
    "AS 1684.2 2010 Amdt 1;",
    "Approved structural engineers plans and specifications; and",
    "Truss manufactures installation details.",
  ]) {
    pdf.text("•", margin + 8, y);
    pdf.text(item, margin + 30, y);
    y += 18;
  }

  if (o.voidClause) {
    y += 14;

    const clause = pdf.splitTextToSize(
      `Advance Carpentry Services acknowledges and accepts full responsibility and liability for any cracking that may occur within the void areas at ${o.address}.`,
      wrap,
    );

    pdf.text(clause, margin, y);
    y += clause.length * 16;
  }

  y += 50;
  pdf.text("Licence No: 384233C", margin, y);
  y += 26;
  pdf.text("ACN: 12 166 309 851", margin, y);

  y = 640;
  pdf.text("Name: ANDREW DAHER | Company Director | Advance Carpentry Services", margin, y);
  y += 54;
  pdf.text("Signature:", margin, y);
  pdf.setDrawColor(120).line(margin + 62, y + 2, margin + 260, y + 2);
  y += 52;
  pdf.text(`Date: ${day}/${month}/${year}`, margin, y);
}

function framing(pdf: jsPDF, o: Extract<CertificateOptions, { kind: "framing" }>) {
  const margin = 42;
  const right = pdf.internal.pageSize.getWidth() - margin;
  const labelW = 134;
  const [year, month, day] = parts(o.date);
  const size = 10.5;
  let y = 60;

  // A two-cell row: bold label on the left, value on the right.
  const row = (label: string, height: number, fill: boolean, draw: (x: number, top: number) => void) => {
    pdf.setDrawColor(120).setLineWidth(0.7);
    if (fill) pdf.setFillColor(242, 242, 242);
    else pdf.setFillColor(255, 255, 255);
    pdf.rect(margin, y, right - margin, height, "FD");
    pdf.line(margin + labelW, y, margin + labelW, y + height);
    pdf.setFont("helvetica", "bold").setFontSize(size);
    pdf.text(pdf.splitTextToSize(label, labelW - 12), margin + 6, y + 16);
    pdf.setFont("helvetica", "normal").setFontSize(size);
    draw(margin + labelW + 6, y);
    y += height + 18;
  };

  pdf.setFont("helvetica", "bold").setFontSize(15);
  pdf.text(["TIMBER FRAME INSTALLATION –", "COMPONENT CERTIFICATE"], margin, y);
  y += 54;

  row("Property Address", 56, false, (x, top) =>
    pdf.text(pdf.splitTextToSize(o.address, right - x - 6), x, top + 16),
  );
  row("CC or CDC Application No.", 38, false, (x, top) => pdf.text(o.applicationNo, x, top + 16));
  row("Description of Work Being Certified", 62, false, (x, top) =>
    pdf.text("Timber Frame Installation", x, top + 16),
  );

  y += 4;
  pdf.setFont("helvetica", "bold").setFontSize(size).text("I hereby certify that:", margin, y);
  y += 22;
  pdf.setFont("helvetica", "normal").setFontSize(size);
  runs(pdf, margin, y, [{ text: "The frame is structurally adequate and has been installed in accordance with the relevant BCA and" }], size);
  y += 15;
  runs(
    pdf,
    margin,
    y,
    [
      { text: "Australian Standards including " },
      { text: "AS1170.1", bold: true },
      { text: ", " },
      { text: "AS1720.1", bold: true },
      { text: ", " },
      { text: "AS1684,", bold: true },
      { text: " the " },
      { text: "NASH Standard Part 1 & 2", bold: true },
      { text: " and" },
    ],
    size,
  );
  y += 15;
  runs(pdf, margin, y, [{ text: "BCA/NCC Volume 2 - 2022 Clause H1D6", bold: true }, { text: "." }], size);
  y += 28;
  pdf.text("I confirm that I am appropriately competent and qualified to certify this element.", margin, y);
  y += 30;

  row("Details of the Person Making the Statement", 176, true, (x, top) => {
    [
      "Name:  Andrew Daher",
      "Email:  Info@advancecarpentryservices.com.au",
      "Phone No.:  0406 641 049",
      "Licence No.:  270963C",
      "Company:  Advance Carpentry Services",
    ].forEach((line, index) => pdf.text(line, x, top + 18 + index * 35));
  });
  row("Date", 22, true, (x, top) =>
    runs(
      pdf,
      x,
      top + 15,
      [
        { text: String(day) },
        { text: ordinal(day), sup: true },
        { text: ` ${MONTHS[month - 1]} ${year}` },
      ],
      size,
    ),
  );
  row("Signature", 86, true, () => {});

  pdf.setFont("helvetica", "normal").setFontSize(8);
  const bottom = pdf.internal.pageSize.getHeight() - 52;
  ["Frame Installation Certificate", "Revision – 1 May 2023", "BCA 2022"].forEach((line, index) =>
    pdf.text(line, right, bottom + index * 11, { align: "right" }),
  );
}

export function exportCertificate(options: CertificateOptions) {
  const pdf = new jsPDF({ unit: "pt", format: "a4" });

  if (options.kind === "compliance") compliance(pdf, options);
  else framing(pdf, options);

  pdf.save(`${certificateFileName(options)}.pdf`);
}
