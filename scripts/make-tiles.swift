// Cuts the official map image into 512 px JPEG tiles (zoom 0-5) with a light colour and sharpness boost.
// macOS only (Core Image). Usage:
//   swift scripts/make-tiles.swift <source.jpg> <out-dir> [sample]
// Zoom 5 is the source at full resolution (11738 x 16384); each level below halves it. Areas outside the image
// are filled with the sea colour, so tile edges blend in. "sample" writes one zoom-4 tile pair for comparison.
import Foundation
import CoreImage
import ImageIO
import UniformTypeIdentifiers

let args = CommandLine.arguments
guard args.count >= 3, let src = CIImage(contentsOf: URL(fileURLWithPath: args[1])) else {
  print("usage: swift make-tiles.swift <source.jpg> <out-dir> [sample]"); exit(1)
}
let out = URL(fileURLWithPath: args[2]), sample = args.count > 3 && args[3] == "sample"
let T: CGFloat = 512, maxZ = 5
let ctx = CIContext(options: [.workingColorSpace: CGColorSpace(name: CGColorSpace.sRGB)!, .cacheIntermediates: false])
let sRGB = CGColorSpace(name: CGColorSpace.sRGB)!

// Colour: a little more contrast, saturation and vibrance than the printed map, which reads as washed out on screen
func enhance(_ img: CIImage, sharpen: Bool) -> CIImage {
  var i = img.applyingFilter("CIColorControls", parameters: [kCIInputSaturationKey: 1.22, kCIInputContrastKey: 1.09, kCIInputBrightnessKey: -0.015])
  i = i.applyingFilter("CIVibrance", parameters: ["inputAmount": 0.22])
  if sharpen { i = i.applyingFilter("CIUnsharpMask", parameters: [kCIInputRadiusKey: 1.1, kCIInputIntensityKey: 0.35]) }
  return i
}
let sea = CIImage(color: CIColor(red: 4/255, green: 174/255, blue: 202/255))
let H0 = src.extent.height // 16384 = 512 * 2^5

func write(_ img: CIImage, _ rect: CGRect, _ url: URL) {
  guard let cg = ctx.createCGImage(img, from: rect, format: .RGBA8, colorSpace: sRGB) else { return }
  try? FileManager.default.createDirectory(at: url.deletingLastPathComponent(), withIntermediateDirectories: true)
  guard let d = CGImageDestinationCreateWithURL(url as CFURL, UTType.jpeg.identifier as CFString, 1, nil) else { return }
  CGImageDestinationAddImage(d, cg, [kCGImageDestinationLossyCompressionQuality: 0.84] as CFDictionary)
  CGImageDestinationFinalize(d)
}

for z in stride(from: maxZ, through: 0, by: -1) {
  let s = pow(2, CGFloat(z - maxZ))
  let scaled = z == maxZ ? src : src.applyingFilter("CILanczosScaleTransform", parameters: [kCIInputScaleKey: s, kCIInputAspectRatioKey: 1])
  let H = (H0 * s).rounded(), W = scaled.extent.width
  let rows = Int((H / T).rounded(.up)), cols = Int((W / T).rounded(.up))
  let grid = CGRect(x: 0, y: 0, width: CGFloat(cols) * T, height: CGFloat(rows) * T)
  // Image sits at the top-left of the tile grid; Core Image's origin is bottom-left
  let placed = scaled.transformed(by: CGAffineTransform(translationX: 0, y: grid.height - H))
  let base = enhance(placed.composited(over: sea).cropped(to: grid), sharpen: z >= 4)
  if sample && z != 4 { continue }
  for x in 0..<cols { for y in 0..<rows {
    if sample && !(x == 8 && y == 7) { continue }
    let r = CGRect(x: CGFloat(x) * T, y: grid.height - CGFloat(y + 1) * T, width: T, height: T)
    write(base, r, out.appendingPathComponent("\(z)/\(x)/\(y).jpg"))
  } }
  print("zoom \(z): \(cols) x \(rows) tiles")
}
