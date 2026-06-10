// 这是顶点 shader，写给显卡看的。
// 它的工作很简单：告诉显卡画一个矩形，后面的雨滴颜色由片元 shader 决定。
precision mediump float;

attribute vec2 a_position;

void main() {
   gl_Position = vec4(a_position,0.0,1.0);
}
