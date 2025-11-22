import { ModInfo, InstallResult } from "../types";
import * as path from "path";
import * as fs from "fs-extra";
import { BaseModProvider } from "./base-providers";

export class FileProvider extends BaseModProvider {
    name = "file";

    canInstall(source: string): boolean {
        return (
            fs.existsSync(source) &&
            (source.endsWith(".zip") || source.endsWith(".dll"))
        );
    }

    async install(source: string): Promise<InstallResult> {
        try {
            const config = await new (
                await import("../core/config-manager")
            ).ConfigManager().getConfig();

            if (source.endsWith(".zip")) {
                return await this.installFromZip(source, config.valheimPath);
            } else if (source.endsWith(".dll")) {
                return await this.installFromDll(source, config.valheimPath);
            }

            throw new Error("Unsupported file type");
        } catch (error) {
            return {
                success: false,
                mod: {
                    id: "unknown",
                    name: "Unknown",
                    author: "Unknown",
                    version: "0.0.0",
                },
                error: error as Error,
            };
        }
    }

    private async installFromZip(
        zipPath: string,
        valheimPath: string
    ): Promise<InstallResult> {
        const modInfo = await this.extractModInfoFromZip(zipPath);

        await this.ensureBepInExStructure(valheimPath);
        const tempDir = path.join(path.dirname(zipPath), "temp_extract");

        await this.extractZip(zipPath, tempDir);
        await this.copyModFiles(
            tempDir,
            path.join(valheimPath, "BepInEx", "plugins")
        );
        await fs.remove(tempDir);

        return {
            success: true,
            mod: modInfo,
            message: `Installed from zip: ${path.basename(zipPath)}`,
        };
    }

    private async installFromDll(
        dllPath: string,
        valheimPath: string
    ): Promise<InstallResult> {
        const modInfo = await this.extractModInfoFromDll(dllPath);

        await this.ensureBepInExStructure(valheimPath);
        const targetPath = path.join(
            valheimPath,
            "BepInEx",
            "plugins",
            path.basename(dllPath)
        );

        await fs.copyFile(dllPath, targetPath);

        return {
            success: true,
            mod: modInfo,
            message: `Installed DLL: ${path.basename(dllPath)}`,
        };
    }

    private async extractModInfoFromZip(zipPath: string): Promise<ModInfo> {
        // Simplified - in reality you'd parse manifest.json or inspect contents
        const baseName = path.basename(zipPath, ".zip");
        return {
            id: baseName.toLowerCase(),
            name: baseName,
            author: "unknown",
            version: "1.0.0",
        };
    }

    private async extractModInfoFromDll(dllPath: string): Promise<ModInfo> {
        const baseName = path.basename(dllPath, ".dll");
        return {
            id: baseName.toLowerCase(),
            name: baseName,
            author: "unknown",
            version: "1.0.0",
        };
    }

    private async copyModFiles(
        sourceDir: string,
        pluginsDir: string
    ): Promise<void> {
        const items = await fs.readdir(sourceDir);

        for (const item of items) {
            const sourcePath = path.join(sourceDir, item);
            const targetPath = path.join(pluginsDir, item);

            if ((await fs.stat(sourcePath)).isDirectory()) {
                await fs.copy(sourcePath, targetPath);
            } else if (item.endsWith(".dll") || item.endsWith(".cfg")) {
                await fs.copyFile(sourcePath, targetPath);
            }
        }
    }
}
