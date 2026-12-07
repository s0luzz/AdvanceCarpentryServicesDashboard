import { zipSync } from "fflate";

export type JobAsset = { folder: string; name: string; url: string };

// Fetches every file and saves them as one zip, a folder per kind of file.
// PDFs are already compressed, so the zip just stores them.
export async function downloadJobAssets(assets: JobAsset[], zipName: string) {
    const files: Record<string, Uint8Array> = {};

    for (const asset of assets) {
        const response = await fetch(asset.url);

        if (!response.ok) {
            throw new Error(`Couldn't get ${asset.name}.`);
        }

        // Two files can share a name: "plan.pdf", "plan (2).pdf".
        const dot = asset.name.lastIndexOf(".");
        const stem = dot > 0 ? asset.name.slice(0, dot) : asset.name;
        const ext = dot > 0 ? asset.name.slice(dot) : "";
        let path = `${asset.folder}/${asset.name}`;

        for (let copy = 2; path in files; copy += 1) {
            path = `${asset.folder}/${stem} (${copy})${ext}`;
        }

        files[path] = new Uint8Array(await response.arrayBuffer());
    }

    const link = document.createElement("a");

    link.href = URL.createObjectURL(
        new Blob([zipSync(files, { level: 0 }) as BlobPart], { type: "application/zip" }),
    );
    link.download = zipName;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(link.href);
}
