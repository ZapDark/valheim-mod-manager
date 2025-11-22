import { InstallResult, ModProvider } from "../types";
import * as path from "path";
import * as fs from "fs-extra";
import AdmZip from "adm-zip";

export abstract class BaseModProvider implements ModProvider {
    abstract name: string;

    abstract canInstall(source: string): boolean;
    abstract install(source: string): Promise<InstallResult>;

    public async extractZip(zipPath: string, targetDir: string): Promise<void> {
        const zip = new AdmZip(zipPath);
        zip.extractAllTo(targetDir, true);
    }

    public async ensureBepInExStructure(valheimPath: string): Promise<void> {
        const pluginsPath = path.join(valheimPath, "BepInEx", "plugins");
        await fs.ensureDir(pluginsPath);
    }

    public async downloadFile(url: string, destination: string): Promise<void> {
        const axios = await import("axios");
        const response = await axios.default.get(url, {
            responseType: "stream",
        });
        const writer = fs.createWriteStream(destination);

        response.data.pipe(writer);

        return new Promise((resolve, reject) => {
            writer.on("finish", resolve);
            writer.on("error", reject);
        });
    }
}
