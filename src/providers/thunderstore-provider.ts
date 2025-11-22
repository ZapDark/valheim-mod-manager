import { ModInfo, InstallResult } from "../types";
import * as path from "path";
import * as fs from "fs-extra";
import { BaseModProvider } from "./base-providers";

interface ThunderstoreMod {
    name: string;
    full_name: string;
    owner: string;
    package_url: string;
    date_created: string;
    date_updated: string;
    uuid4: string;
    rating_score: number;
    is_pinned: boolean;
    is_deprecated: boolean;
    has_nsfw_content: boolean;
    versions: ThunderstoreVersion[];
}

interface ThunderstoreVersion {
    name: string;
    full_name: string;
    description: string;
    icon: string;
    version_number: string;
    dependencies: string[];
    download_url: string;
    downloads: number;
    date_created: string;
    website_url: string;
    is_active: boolean;
}

export class ThunderstoreProvider extends BaseModProvider {
    name = "thunderstore";
    private apiBase = "https://valheim.thunderstore.io/api";

    canInstall(source: string): boolean {
        return (
            source.includes("thunderstore.io") ||
            /^[a-zA-Z0-9]+-[a-zA-Z0-9]+$/.test(source)
        );
    }

    async install(source: string): Promise<InstallResult> {
        try {
            const modInfo = await this.getModInfo(source);
            const downloadUrl = await this.getDownloadUrl(modInfo);

            const config = await new (
                await import("../core/config-manager")
            ).ConfigManager().getConfig();
            const cachePath = path.join(config.cachePath, `${modInfo.id}.zip`);

            await fs.ensureDir(path.dirname(cachePath));
            await this.downloadFile(downloadUrl, cachePath);

            return await this.installFromZip(
                cachePath,
                config.valheimPath,
                modInfo
            );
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

    private async getModInfo(source: string): Promise<ModInfo> {
        if (source.includes("thunderstore.io")) {
            // Parse URL to get author and mod name
            const match = source.match(/package\/([^\/]+)\/([^\/]+)/);
            if (match) {
                const [, author, modName] = match;
                return await this.fetchModInfo(author, modName);
            }
        } else {
            // Assume it's in format "author-modname"
            const [author, modName] = source.split("-");
            return await this.fetchModInfo(author, modName);
        }

        throw new Error(`Invalid Thunderstore source: ${source}`);
    }

    private async fetchModInfo(
        author: string,
        modName: string
    ): Promise<ModInfo> {
        const axios = await import("axios");
        const response = await axios.default.get(
            `${this.apiBase}/v1/package/${author}/${modName}/`
        );
        const data: ThunderstoreMod = response.data;

        const latestVersion = data.versions[0];

        return {
            id: `${author}-${modName}`.toLowerCase(),
            name: modName,
            author: author,
            version: latestVersion.version_number,
            description: latestVersion.description,
            dependencies: latestVersion.dependencies,
        };
    }

    private async getDownloadUrl(modInfo: ModInfo): Promise<string> {
        const axios = await import("axios");
        const [author, modName] = modInfo.id.split("-");
        const response = await axios.default.get(
            `${this.apiBase}/v1/package/${author}/${modName}/`
        );
        const data: ThunderstoreMod = response.data;

        return data.versions[0].download_url;
    }

    private async installFromZip(
        zipPath: string,
        valheimPath: string,
        modInfo: ModInfo
    ): Promise<InstallResult> {
        await this.ensureBepInExStructure(valheimPath);

        const tempDir = path.join(path.dirname(zipPath), "temp", modInfo.id);
        await fs.ensureDir(tempDir);

        // Extract zip
        await this.extractZip(zipPath, tempDir);

        // Thunderstore mods have a specific structure - find and copy the plugins
        const pluginsDir = path.join(valheimPath, "BepInEx", "plugins");
        await this.copyModFiles(tempDir, pluginsDir);

        // Cleanup
        await fs.remove(tempDir);

        return {
            success: true,
            mod: modInfo,
            message: `Successfully installed ${modInfo.name} v${modInfo.version}`,
        };
    }

    private async copyModFiles(
        sourceDir: string,
        pluginsDir: string
    ): Promise<void> {
        // Look for BepInEx folder structure in the extracted files
        const potentialPluginDirs = [
            path.join(sourceDir, "BepInEx", "plugins"),
            path.join(sourceDir, "plugins"),
            sourceDir, // Some mods put DLLs directly in root
        ];

        for (const pluginDir of potentialPluginDirs) {
            if (await fs.pathExists(pluginDir)) {
                await fs.copy(pluginDir, pluginsDir, { overwrite: true });
                return;
            }
        }

        // If no standard structure found, copy everything to plugins
        await fs.copy(sourceDir, pluginsDir, { overwrite: true });
    }
}
