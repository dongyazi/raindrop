const path = require("path")

module.exports = {
  mode: "production",
  entry: path.resolve(__dirname, "rain-engine-entry.ts"),
  output: {
    path: path.resolve(__dirname, "public"),
    filename: "rain-engine.js",
    clean: false,
    library: {
      name: "AlingRainBundle",
      type: "umd",
    },
  },
  resolve: {
    modules: [path.resolve(__dirname, "node_modules"), "node_modules"],
    extensions: [".ts", ".tsx", ".js"],
    extensionAlias: {
      ".js": [".js", ".ts"],
      ".cjs": [".cjs", ".cts"],
      ".mjs": [".mjs", ".mts"],
    },
  },
  module: {
    rules: [
      {
        test: /\.([cm]?ts|tsx)$/,
        loader: "ts-loader",
        options: {
          transpileOnly: true,
          compilerOptions: {
            module: "esnext",
            moduleResolution: "node",
          },
        },
      },
    ],
  },
}
