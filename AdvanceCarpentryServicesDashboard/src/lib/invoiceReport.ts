import { jsPDF } from "jspdf";

import { reportFinish, reportHeader } from "../components/pdf-editor/exportBeamReport";
import { formatCurrency, formatDate } from "./format";

export type InvoiceReportRow = {
    number: number;
    job: string;
    address: string;
    description: string;
    date: string;
    status: string;
    amountIncGst: number;
};

// Prints what is on screen: the filtered invoices, in the table's order,
// with the total and what each status adds up to.
export function exportInvoiceReport(rows: InvoiceReportRow[], filterLines: string[]) {
    const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
    const margin = 40;
    const width = pdf.internal.pageSize.getWidth();
    const height = pdf.internal.pageSize.getHeight();
    const left = { number: margin, job: 105, description: 295, date: 525, status: 598 };
    const amountX = width - margin;

    const lines = [`${rows.length} invoice${rows.length === 1 ? "" : "s"}`, ...filterLines].flatMap(
        (line) => pdf.setFontSize(11).splitTextToSize(line, width - margin * 2) as string[],
    );
    let y = reportHeader(pdf, "Invoice report", lines, margin);

    const heading = () => {
        pdf.setFont("helvetica", "bold").setFontSize(9);
        pdf.text("INVOICE #", left.number, y);
        pdf.text("JOB", left.job, y);
        pdf.text("DESCRIPTION", left.description, y);
        pdf.text("DATE", left.date, y);
        pdf.text("STATUS", left.status, y);
        pdf.text("AMOUNT INC GST", amountX, y, { align: "right" });
        pdf.setDrawColor(150).line(margin, y + 6, width - margin, y + 6);
        y += 20;
        pdf.setFont("helvetica", "normal").setFontSize(9);
    };

    heading();

    for (const row of rows) {
        const job = pdf.splitTextToSize(row.job, 180) as string[];
        const address = pdf.splitTextToSize(row.address, 180) as string[];
        const description = pdf.splitTextToSize(row.description, 220) as string[];
        const rowHeight = Math.max(job.length + address.length, description.length) * 11 + 7;

        if (y + rowHeight > height - margin) {
            pdf.addPage();
            y = margin;
            heading();
        }

        pdf.text(String(row.number), left.number, y);
        pdf.text(job, left.job, y);
        pdf.setTextColor(110).text(address, left.job, y + job.length * 11).setTextColor(0);
        pdf.text(description, left.description, y);
        pdf.text(formatDate(row.date), left.date, y);
        pdf.text(row.status, left.status, y);
        pdf.text(formatCurrency(row.amountIncGst), amountX, y, { align: "right" });
        y += rowHeight;
    }

    const byStatus = new Map<string, number>();

    for (const row of rows) {
        byStatus.set(row.status, (byStatus.get(row.status) ?? 0) + row.amountIncGst);
    }

    const totalLines = [
        ...(byStatus.size > 1 ? [...byStatus].map(([status, sum]) => [status, sum] as const) : []),
        ["Total", rows.reduce((sum, row) => sum + row.amountIncGst, 0)] as const,
    ];

    if (y + totalLines.length * 16 + 20 > height - margin) {
        pdf.addPage();
        y = margin;
    }

    pdf.setDrawColor(150).line(margin, y - 6, width - margin, y - 6);
    y += 10;

    for (const [label, sum] of totalLines) {
        pdf.setFont("helvetica", label === "Total" ? "bold" : "normal").setFontSize(10);
        pdf.text(label, left.status, y);
        pdf.text(formatCurrency(sum), amountX, y, { align: "right" });
        y += 16;
    }

    reportFinish(pdf, y + 14, margin, `Invoice report ${new Date().toLocaleDateString("en-CA")}.pdf`);
}
