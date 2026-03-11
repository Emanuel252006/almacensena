//ESTO NO DEBE TOCARSE, YA ESTA FUNCIONAL
import app from "./app.js";
import { config } from "dotenv";
import { spawn } from "child_process";
import { existsSync } from "fs";
import { platform } from "os";
import "./conexion.js";
config();

const { PORT } = process.env;
const port = PORT || 9030;

function abrirEnChrome(url) {
  if (platform() !== "win32") {
    spawn("google-chrome", [url], { detached: true, stdio: "ignore" }).unref();
    return;
  }
  const rutasChrome = [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    process.env.LOCALAPPDATA + "\\Google\\Chrome\\Application\\chrome.exe",
  ];
  const chromeExe = rutasChrome.find((p) => p && existsSync(p));
  if (chromeExe) {
    spawn(chromeExe, [url], { detached: true, stdio: "ignore" }).unref();
  }
}

//puerto que estan ubicados
app.listen(port, () => {
  console.log(`App run on port ${port}`);
  abrirEnChrome(`http://localhost:${port}`);
});
