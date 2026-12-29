import Foundation
import CoreText

// Shape one run with native fallback, without reading a whole TTC into Node.
let family = CommandLine.arguments[1]
let descriptor = CTFontDescriptorCreateWithAttributes([kCTFontFamilyNameAttribute:family] as CFDictionary)
let font = CTFontCreateWithFontDescriptor(descriptor, 1000, nil)
guard (CTFontCopyFamilyName(font) as String).caseInsensitiveCompare(family) == .orderedSame else { exit(1) }
let text = String(decoding: FileHandle.standardInput.readDataToEndOfFile(), as: UTF8.self)
let attributed = NSAttributedString(string: text, attributes: [NSAttributedString.Key(kCTFontAttributeName as String):font])
let line = CTLineCreateWithAttributedString(attributed)
let width = CTLineGetTypographicBounds(line, nil, nil, nil)
let path = CGMutablePath()
for run in CTLineGetGlyphRuns(line) as! [CTRun] {
    let face = (CTRunGetAttributes(run) as NSDictionary)[kCTFontAttributeName] as! CTFont
    let n = CTRunGetGlyphCount(run)
    var glyphs = [CGGlyph](repeating:0,count:n)
    var points = [CGPoint](repeating:.zero,count:n)
    CTRunGetGlyphs(run, CFRange(), &glyphs)
    CTRunGetPositions(run, CFRange(), &points)
    for i in 0..<n {
        var t = CGAffineTransform(translationX:points[i].x,y:points[i].y)
        if let glyph = CTFontCreatePathForGlyph(face,glyphs[i],&t) { path.addPath(glyph) }
    }
}
var svg = ""
path.applyWithBlock { element in
    let e = element.pointee
    func pair(_ i:Int)->String { "\(e.points[i].x) \(e.points[i].y)" }
    switch e.type {
    case .moveToPoint: svg += "M"+pair(0)
    case .addLineToPoint: svg += "L"+pair(0)
    case .addQuadCurveToPoint: svg += "Q"+pair(0)+" "+pair(1)
    case .addCurveToPoint: svg += "C"+pair(0)+" "+pair(1)+" "+pair(2)
    case .closeSubpath: svg += "Z"
    @unknown default: break
    }
}
let box = path.isEmpty ? CGRect.zero : path.boundingBoxOfPath
let result: [String:Any] = ["width":width,"top":box.maxY,"bottom":box.minY,"svg":svg]
FileHandle.standardOutput.write(try JSONSerialization.data(withJSONObject:result))
