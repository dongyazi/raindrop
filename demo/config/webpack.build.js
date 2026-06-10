const path = require("path")
const HtmlWebpackPlugin = require("html-webpack-plugin")
const { CleanWebpackPlugin } = require("clean-webpack-plugin")

// 这是“发布时”用的配置，运行 npm run build 时会用到它。
module.exports = {
  // 这里从真正的库源码开始打包，不是从 demo 页面开始。
  entry: "/src/index.ts",
  mode: "production",
  output: {
    path: path.resolve(__dirname, "../dist"),
    filename: "dist/aling.[name].js",
    library: {
      // 打包后，别人可以通过 Aling 这个名字使用这个雨景库。
      name: "Aling",
      type: "umd",
    },
  },
  resolve: {
    // import 文件时如果没写后缀，就按下面这些后缀试着找。
    extensions: [".ts", ".tsx", ".js"],
    alias: {
      // @ 代表 src 文件夹，写路径时可以少写很多 ../。
      "@": path.resolve(__dirname, "../src"), // @ 代表 src 文件夹。
    },
    // 有些代码会写 .js 后缀，这里让它也能找到对应的 .ts 文件。
    extensionAlias: {
      ".js": [".js", ".ts"],
      ".cjs": [".cjs", ".cts"],
      ".mjs": [".mjs", ".mts"],
    },
  },
  module: {
    rules: [
      // 遇到 ts/tsx 文件时，用 ts-loader 把它们变成浏览器能运行的 JS。
      { test: /\.([cm]?ts|tsx)$/, loader: "ts-loader" },
      {
        test: /\.s[ac]ss$/i,
        use: [
          // 把样式放进页面里的 style 标签。
          "style-loader",
          // 让 JS 代码也能 import CSS 文件。
          "css-loader",
          // 把 Sass 写法变成普通 CSS。
          "sass-loader",
        ],
      },
      {
        test: /\.(png|svg|jpg|jpeg|gif)$/i,
        // 遇到图片文件时，把它复制到打包结果里。
        type: "asset/resource",
      },
      {
        test: /\.less$/i,
        use: [
          // 把 Less 写法变成普通 CSS。
          "style-loader",
          "css-loader",
          "less-loader",
        ],
      },
      {
        test: /\.css$/i,
        use: [
          {
            loader: "style-loader",
          },
          {
            loader: "css-loader",
            options: {
              modules: undefined,
            },
          },
        ],
      },
    ],
  },
  externals: {
    // 这些大依赖不放进雨景库里，谁使用这个库，谁自己安装它们。
    react: {
      root: "React",
      commonjs: "react",
      commonjs2: "react",
      amd: "react",
    },
    antd: {
      root: "Antd",
      commonjs: "antd",
      commonjs2: "antd",
      amd: "antd",
    },
    "antd-mobile": {
      root: "AntdMobile",
      commonjs: "antd-mobile",
      commonjs2: "antd-mobile",
      amd: "antd-mobile",
    },
    "@mui/system": {
      root: "@mui/system",
      commonjs: "@mui/system",
      commonjs2: "@mui/system",
      amd: "@mui/system",
    },
    "@emotion/styled": {
      root: "@emotion/styled",
      commonjs: "@emotion/styled",
      commonjs2: "@emotion/styled",
      amd: "@emotion/styled",
    },
    "@emotion/react": {
      root: "@emotion/react",
      commonjs: "@emotion/react",
      commonjs2: "@emotion/react",
      amd: "@emotion/react",
    },
    "antd-mobile-icons": {
      root: "antd-mobile-icons",
      commonjs: "antd-mobile-icons",
      commonjs2: "antd-mobile-icons",
      amd: "antd-mobile-icons",
    },
  },
  // 每次打包前先清空 dist 文件夹，避免旧文件混在里面。
  plugins: [new CleanWebpackPlugin()],
  optimization: {
    // 打包时尽量去掉没用到的代码，并把公共代码分开。
    usedExports: true,
    splitChunks: {
      chunks: "all",
    },
  },
}
