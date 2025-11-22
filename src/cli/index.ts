#!/usr/bin/env node

import { Command } from "commander";
import chalk from "chalk";
import figlet from "figlet";
import { ConfigManager } from "../core/config-manager";
import { ModManager } from "../core/mod-manager";

const program = new Command();

console.log(chalk.blue(figlet.textSync("VMM", { horizontalLayout: "full" })));

program.name("vmm").description("Valheim Mod Manager CLI").version("1.0.0");

program
    .command("config")
    .description("Manage configuration")
    .option("--set-valheim-path <path>", "Set Valheim installation path")
    .action(async (options) => {
        const configManager = new ConfigManager();

        if (options.setValheimPath) {
            await configManager.saveConfig({
                valheimPath: options.setValheimPath,
            });
            console.log(chalk.green("✓ Valheim path updated"));
        } else {
            const config = await configManager.getConfig();
            console.log("Current configuration:");
            console.log(`Valheim Path: ${config.valheimPath || "Not set"}`);
            console.log(`Cache Path: ${config.cachePath}`);
        }
    });

program
    .command("install <source>")
    .description("Install a mod from URL, file path, or mod ID")
    .action(async (source) => {
        try {
            const modManager = new ModManager();
            const result = await modManager.installMod(source);

            if (result.success) {
                console.log(chalk.green(`✓ ${result.message}`));
            } else {
                console.log(
                    chalk.red(
                        `✗ Failed to install mod: ${result.error?.message}`
                    )
                );
            }
        } catch (error) {
            console.log(chalk.red(`✗ Error: ${error}`));
        }
    });

program
    .command("list")
    .description("List installed mods")
    .action(async () => {
        const modManager = new ModManager();
        const mods = await modManager.getInstalledMods();

        if (mods.length === 0) {
            console.log("No mods installed");
            return;
        }

        console.log("Installed mods:");
        mods.forEach((mod) => {
            console.log(
                `  ${chalk.cyan(mod.name)} v${mod.version} by ${mod.author}`
            );
        });
    });

program.parse();
