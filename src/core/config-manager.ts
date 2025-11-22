import * as fs from "fs-extra";
import * as path from "path";
import { Config } from "../types";

export class ConfigManager {
    private configPath: string;
    private defaultConfig: Config;

    constructor() {
        this.configPath = path.join(
            process.env.APPDATA ||
                (process.platform === "darwin"
                    ? path.join(process.env.HOME!, "Library/Preferences")
                    : path.join(process.env.HOME!, ".config")),
            "valheim-mod-manager",
            "config.json"
        );

        this.defaultConfig = {
            valheimPath: this.findDefaultValheimPath(),
            modsPath: "",
            cachePath: path.join(__dirname, "../../mods-cache"),
            providers: {
                thunderstore: {
                    enabled: true,
                    apiUrl: "https://valheim.thunderstore.io/api",
                },
            },
        };
    }

    async getConfig(): Promise<Config> {
        try {
            if (await fs.pathExists(this.configPath)) {
                const userConfig = await fs.readJson(this.configPath);
                return { ...this.defaultConfig, ...userConfig };
            }
            return this.defaultConfig;
        } catch (error) {
            console.warn("Failed to load config, using defaults:", error);
            return this.defaultConfig;
        }
    }

    async saveConfig(config: Partial<Config>): Promise<void> {
        try {
            const currentConfig = await this.getConfig();
            const newConfig = { ...currentConfig, ...config };

            await fs.ensureDir(path.dirname(this.configPath));
            await fs.writeJson(this.configPath, newConfig, { spaces: 2 });
        } catch (error) {
            throw new Error(`Failed to save config: ${error}`);
        }
    }

    private findDefaultValheimPath(): string {
        const commonPaths = [
            "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Valheim",
            "D:\\Steam\\steamapps\\common\\Valheim",
            path.join(
                process.env.HOME!,
                ".steam/steam/steamapps/common/Valheim"
            ), // Linux
        ];

        for (const potentialPath of commonPaths) {
            if (
                fs.existsSync(potentialPath) &&
                fs.existsSync(path.join(potentialPath, "valheim.exe"))
            ) {
                return potentialPath;
            }
        }

        return "";
    }
}
