import { jsPDF } from "jspdf";

import { reportFinish, reportHeader } from "../components/pdf-editor/exportBeamReport";
import { formatCurrency, formatDate } from "./format";
import { invoicedTotal, quoteDifference, type SupplierCost } from "./supplierCost";

export type MaterialJob = {
    id: string;
    name: string;
    address: string;
    status?: string;
    date: string;
    supplierCost?: SupplierCost;
};

// Stands in for "no supplier entered" in the supplier list.
export const NO_SUPPLIER = "(none entered)";

export type MaterialFilters = {
    from: string; // yyyy-mm-dd, date the job was added
    to: string;
    statuses: string[]; // empty = all
    suppliers: string[]; // empty = all
    quotedMin: string;
    quotedMax: string;
    invoicedMin: string;
    invoicedMax: string;
    difference: "any" | "under" | "over" | "on";
    cost: "any" | "with" | "without";
    credit: "any" | "with" | "without";
};

export const NO_FILTERS: MaterialFilters = {
    from: "",
    to: "",
    statuses: [],
    suppliers: [],
    quotedMin: "",
    quotedMax: "",
    invoicedMin: "",
    invoicedMax: "",
    difference: "any",
    cost: "any",
    credit: "any",
};

export const DIFFERENCE_LABELS = { any: "Any", under: "Under quote", over: "Over quote", on: "On quote" };
export const COST_LABELS = { any: "Any", with: "With supplier cost", without: "No supplier cost" };
export const CREDIT_LABELS = { any: "Any", with: "Has a credit note", without: "No credit note" };

export const hasCost = (job: MaterialJob) =>
    Boolean(
        job.supplierCost &&
            (job.supplierCost.supplier ||
                job.supplierCost.quotedAmount !== null ||
                job.supplierCost.invoices.length > 0),
    );

export const supplierOf = (job: MaterialJob) => job.supplierCost?.supplier?.trim() || NO_SUPPLIER;

// Suppliers are typed by hand, so "NSW Timber" and "NSW TIMBER" are one.
export const supplierNames = (jobs: MaterialJob[]) =>
    [
        ...new Map(jobs.map((job) => [supplierOf(job).toLowerCase(), supplierOf(job)])).values(),
    ].sort((a, b) => a.localeCompare(b));

// A missing amount never falls inside a range that has been set.
const inRange = (value: number | null, min: string, max: string) =>
    (min === "" && max === "") ||
    (value !== null && (min === "" || value >= Number(min)) && (max === "" || value <= Number(max)));

export function matchesFilters(job: MaterialJob, filters: MaterialFilters) {
    // The job's date in local time, comparable with a date input's value.
    const day = job.date ? new Date(job.date).toLocaleDateString("en-CA") : "";
    const difference = quoteDifference(job.supplierCost);
    const credit = Boolean(job.supplierCost?.invoices.some((invoice) => invoice.amount < 0));

    return (
        (!filters.from || day >= filters.from) &&
        (!filters.to || (day !== "" && day <= filters.to)) &&
        (filters.statuses.length === 0 || filters.statuses.includes(job.status ?? "Quoted")) &&
        (filters.suppliers.length === 0 ||
            filters.suppliers.some((name) => name.toLowerCase() === supplierOf(job).toLowerCase())) &&
        inRange(job.supplierCost?.quotedAmount ?? null, filters.quotedMin, filters.quotedMax) &&
        inRange(
            hasCost(job) ? invoicedTotal(job.supplierCost) : null,
            filters.invoicedMin,
            filters.invoicedMax,
        ) &&
        (filters.difference === "any" ||
            (difference !== null &&
                (filters.difference === "on"
                    ? difference === 0
                    : filters.difference === "under"
                      ? difference > 0
                      : difference < 0))) &&
        (filters.cost === "any" || hasCost(job) === (filters.cost === "with")) &&
        (filters.credit === "any" || credit === (filters.credit === "with"))
    );
}

// One line per filter that is switched on, for the button count and the report.
export function describeFilters(filters: MaterialFilters) {
    const range = (label: string, min: string, max: string, show: (value: string) => string) =>
        min || max
            ? `${label}: ${min ? show(min) : "any"} to ${max ? show(max) : "any"}`
            : "";
    const money = (value: string) => formatCurrency(Number(value));

    return [
        range("Date added", filters.from, filters.to, formatDate),
        filters.statuses.length ? `Status: ${filters.statuses.join(", ")}` : "",
        filters.suppliers.length ? `Supplier: ${filters.suppliers.join(", ")}` : "",
        range("Quoted", filters.quotedMin, filters.quotedMax, money),
        range("Invoiced", filters.invoicedMin, filters.invoicedMax, money),
        filters.difference !== "any" ? `Difference: ${DIFFERENCE_LABELS[filters.difference]}` : "",
        filters.cost !== "any" ? `Supplier cost: ${COST_LABELS[filters.cost]}` : "",
        filters.credit !== "any" ? `Credit notes: ${CREDIT_LABELS[filters.credit]}` : "",
    ].filter(Boolean);
}

// Totals only count jobs that have a quote entered, so the difference adds up.
export function quoteTotals(jobs: MaterialJob[]) {
    const quoted = jobs.filter((job) => job.supplierCost?.quotedAmount != null);
    const quotedSum = quoted.reduce((sum, job) => sum + (job.supplierCost?.quotedAmount ?? 0), 0);
    const invoicedSum = quoted.reduce((sum, job) => sum + invoicedTotal(job.supplierCost), 0);

    return {
        count: quoted.length,
        quoted: quotedSum,
        invoiced: invoicedSum,
        difference: Math.round((quotedSum - invoicedSum) * 100) / 100,
    };
}

const differenceText = (difference: number | null) =>
    difference === null
        ? "-"
        : difference === 0
          ? "On quote"
          : `${formatCurrency(Math.abs(difference))} ${difference > 0 ? "under" : "over"}`;

// Prints what is on screen: the filtered jobs, in the table's order.
export function exportMaterialReport(jobs: MaterialJob[], filterLines: string[]) {
    const pdf = new jsPDF({ unit: "pt", format: "a4", orientation: "landscape" });
    const margin = 40;
    const width = pdf.internal.pageSize.getWidth();
    const height = pdf.internal.pageSize.getHeight();
    const left = { address: margin, date: 235, status: 305, supplier: 405 };
    const right = { quoted: 610, invoiced: 695, difference: width - margin };

    const lines = [`${jobs.length} job${jobs.length === 1 ? "" : "s"}`, ...filterLines].flatMap(
        (line) => pdf.setFontSize(11).splitTextToSize(line, width - margin * 2) as string[],
    );
    let y = reportHeader(pdf, "Supplier costs report", lines, margin);

    const heading = () => {
        pdf.setFont("helvetica", "bold").setFontSize(9);
        pdf.text("ADDRESS", left.address, y);
        pdf.text("DATE", left.date, y);
        pdf.text("STATUS", left.status, y);
        pdf.text("SUPPLIER", left.supplier, y);
        pdf.text("QUOTED", right.quoted, y, { align: "right" });
        pdf.text("INVOICED", right.invoiced, y, { align: "right" });
        pdf.text("DIFFERENCE", right.difference, y, { align: "right" });
        pdf.setDrawColor(150).line(margin, y + 6, width - margin, y + 6);
        y += 20;
        pdf.setFont("helvetica", "normal").setFontSize(9);
    };

    heading();

    for (const job of jobs) {
        const cost = job.supplierCost;
        const address = pdf.splitTextToSize(job.address || job.name, 185) as string[];
        const supplier = pdf.splitTextToSize(cost?.supplier || "-", 135) as string[];
        const rowHeight = Math.max(address.length, supplier.length) * 11 + 7;

        if (y + rowHeight > height - margin) {
            pdf.addPage();
            y = margin;
            heading();
        }

        pdf.text(address, left.address, y);
        pdf.text(formatDate(job.date), left.date, y);
        pdf.text(job.status ?? "Quoted", left.status, y);
        pdf.text(supplier, left.supplier, y);
        pdf.text(
            cost?.quotedAmount != null ? formatCurrency(cost.quotedAmount) : "-",
            right.quoted,
            y,
            { align: "right" },
        );
        pdf.text(hasCost(job) ? formatCurrency(invoicedTotal(cost)) : "-", right.invoiced, y, {
            align: "right",
        });
        pdf.text(differenceText(quoteDifference(cost)), right.difference, y, { align: "right" });
        y += rowHeight;
    }

    const totals = quoteTotals(jobs);

    if (y + 30 > height - margin) {
        pdf.addPage();
        y = margin;
    }

    pdf.setDrawColor(150).line(margin, y - 6, width - margin, y - 6);
    y += 10;
    pdf.setFont("helvetica", "bold").setFontSize(10);
    pdf.text(`Total (${totals.count} job${totals.count === 1 ? "" : "s"} with a quote)`, margin, y);
    pdf.text(formatCurrency(totals.quoted), right.quoted, y, { align: "right" });
    pdf.text(formatCurrency(totals.invoiced), right.invoiced, y, { align: "right" });
    pdf.text(differenceText(totals.difference), right.difference, y, { align: "right" });

    reportFinish(
        pdf,
        y + 30,
        margin,
        `Supplier costs report ${new Date().toLocaleDateString("en-CA")}.pdf`,
    );
}
