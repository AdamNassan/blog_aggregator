import fs from "fs";
import os from "os";
import path from "path";

// Type definition for the config object
export type Config = {
  dbUrl: string;
  currentUserName?: string;
};

// Helper function to get the config file path
function getConfigFilePath(): string {
  return path.join(os.homedir(), ".gatorconfig.json");
}

// Helper function to write config to file
function writeConfig(cfg: Config): void {
  const configPath = getConfigFilePath();
  const jsonData = {
    db_url: cfg.dbUrl,
    current_user_name: cfg.currentUserName,
  };
  fs.writeFileSync(configPath, JSON.stringify(jsonData, null, 2), "utf-8");
}

// Helper function to validate the parsed config
function validateConfig(rawConfig: any): Config {
  if (typeof rawConfig !== "object" || rawConfig === null) {
    throw new Error("Invalid config: must be an object");
  }

  if (typeof rawConfig.db_url !== "string") {
    throw new Error("Invalid config: db_url must be a string");
  }

  return {
    dbUrl: rawConfig.db_url,
    currentUserName: rawConfig.current_user_name,
  };
}

// Export: Read config from file
export function readConfig(): Config {
  const configPath = getConfigFilePath();
  const fileContents = fs.readFileSync(configPath, "utf-8");
  const rawConfig = JSON.parse(fileContents);
  return validateConfig(rawConfig);
}

// Export: Set user and write to file
export function setUser(username: string): void {
  const cfg = readConfig();
  cfg.currentUserName = username;
  writeConfig(cfg);
}
