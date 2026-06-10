interface ImageSource {
  name: string
  src: string
  img?: HTMLImageElement
}

interface LoadedImage {
  name: string
  img: HTMLImageElement
  src: string
}

interface ImageResult {
  [key: string]: {
    img: HTMLImageElement
    src: string
  }
}

type OnLoadCallback = (img: HTMLImageElement, index: number) => void

// 加载一张图片。
// 图片加载是异步的：不是代码写完就立刻有图片，要等浏览器下载完成。
function loadImage(
  src: string | ImageSource,
  i: number,
  onLoad?: OnLoadCallback
): Promise<LoadedImage> {
  return new Promise((resolve, reject) => {
    let imageSource: ImageSource

    if (typeof src === "string") {
      // 如果只传了图片地址，就自动给它起一个名字。
      imageSource = {
        name: "image" + i,
        src,
      }
    } else {
      imageSource = src
    }

    // new Image() 可以理解成创建一个“图片对象”，再给它设置 src 开始下载。
    let img = new Image()
    imageSource.img = img
    img.addEventListener("load", (event) => {
      if (typeof onLoad === "function") {
        onLoad.call(null, img, i)
      }
      resolve(imageSource as LoadedImage)
    })

    // 加一个时间戳，避免浏览器一直拿旧图片。
    const timestamp = new Date().getTime()
    const separator = imageSource.src.includes("?") ? "&" : "?"
    img.src = `${imageSource.src}${separator}_t=${timestamp}`
  })
}

// 一次加载很多张图片。
// Promise.all 的意思是：所有图片都加载完，才算整体完成。
function loadImages(
  images: (string | ImageSource)[],
  onLoad?: OnLoadCallback
): Promise<LoadedImage[]> {
  return Promise.all(
    images.map((src, i) => {
      return loadImage(src, i, onLoad)
    })
  )
}

// 对外使用的图片加载器。
// 返回结果会按名字整理好，比如 result.dropAlpha、result.dropColor。
export default function ImageLoader(
  images: (string | ImageSource)[],
  onLoad?: OnLoadCallback
): Promise<ImageResult> {
  return new Promise((resolve, reject) => {
    loadImages(images, onLoad).then((loadedImages) => {
      let r: ImageResult = {}
      loadedImages.forEach((curImage) => {
        r[curImage.name] = {
          img: curImage.img,
          src: curImage.src,
        }
      })

      resolve(r)
    })
  })
}
