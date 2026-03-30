const path = require("path");

(async () => {
  const rcedit = (await import("rcedit")).default;

  const exePath = path.join(
    __dirname,
    "release",
    "RDS Elite-win32-x64",
    "RDS Elite.exe"
  );

  await rcedit(exePath, {
    icon: path.join(__dirname, "build", "icon.ico"),
  });

  console.log("✅ Icon fixed successfully");
})();