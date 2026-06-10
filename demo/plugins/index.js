// 这是一个还没真正开始工作的 Webpack 插件。
// 可以先把它当成一个空壳，后面要加自动生成路由等功能时，再往里面写代码。
module.exports = class RoutePlugin {
  constructor() {}

  // Webpack 打包时会调用 apply，真正的插件逻辑一般从这里开始写。
  apply(compiler) {}
};
