const path = require("path")
const HtmlWebpackPlugin = require("html-webpack-plugin")

// 这是“开发时”用的配置，运行 npm start 时会用到它。
module.exports = {
  // Webpack 会先从这个文件开始读代码，就像看书先从第一页开始。
  entry: "/index.tsx",
  mode: "development",
  output: {
    path: path.resolve(__dirname, "../dist"),
    filename: "webpack.[name].js",
  },
  devServer: {
    // 如果刷新页面后地址不是首页，也先返回 index.html，再让 React 自己决定显示哪个页面。
    historyApiFallback: true,
    static: [
      {
        directory: path.resolve(__dirname, "../public"), // public 里的图片、视频等静态文件从这里读。
        publicPath: "/", // 浏览器访问这些文件时，从网站根路径开始找。
      },
      {
        directory: path.resolve(__dirname, "../dist"), // dist 是打包后的文件夹，也让开发服务器能访问它。
        publicPath: "/dist/",
      },
    ],
    hot: true,
    // 自动找一个没被占用的端口，避免端口被别人用着时启动失败。
    port: "auto",
  },
  resolve: {
    // 找第三方包时，先来 demo/node_modules 找。
    modules: [path.resolve(__dirname, "../node_modules"), "node_modules"],
    // import 文件时如果没写后缀，就按下面这些后缀试着找。
    extensions: [".ts", ".tsx", ".js"],
    alias: {
      "@": path.resolve(__dirname, "../../src"), // @ 代表外层 src 文件夹。
      "@@": path.resolve(__dirname, "../../demo"), // @@ 代表当前 demo 文件夹。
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
      {
        test: /\.([cm]?ts|tsx)$/,
        loader: "ts-loader",
        options: {
          // 开发预览时先把页面跑起来，不因为一些类型提示问题卡住。
          transpileOnly: true,
          compilerOptions: {
            baseUrl: path.resolve(__dirname, ".."),
            paths: {
              // 告诉 TypeScript：@ 和 @@ 这些短名字到底代表哪个文件夹。
              "@/*": ["../src/*"],
              "@@/*": ["*"],
              "core-js": ["node_modules/core-js"],
              "gsap": ["node_modules/gsap"],
            },
          },
        },
      },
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
        // 遇到图片文件时，把它当成页面资源处理。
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
  plugins: [
    new HtmlWebpackPlugin({
      title: "Align-lib",
      // 用 public/index.html 当页面底板，再把打包好的 JS 自动放进去。
      template: "./public/index.html",
    }),
  ],
  optimization: {
    // 打包时尽量去掉没用到的代码，并把第三方包单独分出来。
    usedExports: true,
    splitChunks: {
      chunks: "all",
    },
  },
}
