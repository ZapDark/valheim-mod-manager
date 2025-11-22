export interface ModInfo {
    id: string;
    name: string;
    author: string;
    version: string;
    description?: string;
    dependencies?: string[];
}

export interface InstalledMod extends ModInfo {
    installPath: string;
    installDate: Date;
}

export interface InstallResult {
    success: boolean;
    mod: ModInfo;
    message?: string;
    error?: Error;
}

export interface ModProvider {
    name: string;
    canInstall(source: string): boolean;
    install(source: string): Promise<InstallResult>;
}

export interface Config {
    valheimPath: string;
    modsPath: string;
    cachePath: string;
    providers: {
        thunderstore: {
            enabled: boolean;
            apiUrl: string;
        };
    };
}

export type InstallSource = string | FileInstallSource | URLInstallSource;

export interface FileInstallSource {
    type: "file";
    path: string;
}

export interface URLInstallSource {
    type: "url";
    url: string;
}
