import { ModProvider, InstallResult, InstalledMod } from "../types";
import { ConfigManager } from "./config-manager";
import { ThunderstoreProvider } from "../providers/thunderstore-provider";
import { FileProvider } from "../providers/file-provider";
import * as fs from "fs-extra";
import * as path from "path";

export class ModManager {
    private providers: ModProvider[];
    private configManager: ConfigManager;

    constructor() {
        this.configManager = new ConfigManager();
        this.providers = [new ThunderstoreProvider(), new FileProvider()];
    }

    async installMod(source: string): Promise<InstallResult> {
        const provider = this.providers.find((p) => p.canInstall(source));

        if (!provider) {
            throw new Error(`No provider found for source: ${source}`);
        }

        return await provider.install(source);
    }

    async getInstalledMods(): Promise<InstalledMod[]> {
        const config = await this.configManager.getConfig();
        const pluginsPath = path.join(config.valheimPath, "BepInEx", "plugins");

        if (!(await fs.pathExists(pluginsPath))) {
            return [];
        }

        const mods: InstalledMod[] = [];
        const items = await fs.readdir(pluginsPath);

        for (const item of items) {
            if (item.endsWith(".dll")) {
                const stats = await fs.stat(path.join(pluginsPath, item));
                mods.push({
                    id: item.replace(".dll", "").toLowerCase(),
                    name: item.replace(".dll", ""),
                    author: "unknown",
                    version: "1.0.0",
                    installPath: path.join(pluginsPath, item),
                    installDate: stats.birthtime,
                });
            }
        }

        return mods;
    }

    async removeMod(modId: string): Promise<void> {
        const config = await this.configManager.getConfig();
        const pluginsPath = path.join(config.valheimPath, "BepInEx", "plugins");

        // Look for files related to this mod
        const items = await fs.readdir(pluginsPath);
        const filesToRemove = items.filter((item) =>
            item.toLowerCase().includes(modId.toLowerCase())
        );

        for (const file of filesToRemove) {
            await fs.remove(path.join(pluginsPath, file));
        }
    }
}
