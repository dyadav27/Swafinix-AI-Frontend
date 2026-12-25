import { mkdir, copyFile } from "node:fs/promises";
for (const route of ["login", "signup", "chatpage", "dashboard"]) {
  await mkdir("dist/" + route, { recursive: true });
  await copyFile("dist/index.html", "dist/" + route + "/index.html");
}
