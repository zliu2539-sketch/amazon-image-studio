import { useState, useRef, type ChangeEvent, type DragEvent } from "react"
import { submitTask, useStore } from "../store"
import { PhotoIcon, CloseIcon } from "./icons"

const FIELD_CLASS = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-blue-400 focus:ring-2 focus:ring-blue-500/20 dark:border-white/[0.08] dark:bg-gray-950 dark:text-gray-100 dark:placeholder:text-gray-500"

const TRANSLATE_LANGUAGES = [
  { value: "zh", label: "中文" },
  { value: "en", label: "英语" },
  { value: "de", label: "德语" },
  { value: "fr", label: "法语" },
  { value: "es", label: "西班牙语" },
  { value: "it", label: "意大利语" },
  { value: "pt", label: "葡萄牙语" },
  { value: "ja", label: "日语" },
  { value: "ko", label: "韩语" },
  { value: "ar", label: "阿拉伯语" },
  { value: "nl", label: "荷兰语" },
  { value: "pl", label: "波兰语" },
  { value: "sv", label: "瑞典语" },
  { value: "tr", label: "土耳其语" },
] as const

export default function ImageTranslator() {
  const [uploadedImage, setUploadedImage] = useState<string | null>(null)
  const [sourceLang, setSourceLang] = useState("zh")
  const [targetLang, setTargetLang] = useState("en")
  const [imageDescription, setImageDescription] = useState("")
  const [textToTranslate, setTextToTranslate] = useState("")
  const [isTranslating, setIsTranslating] = useState(false)
  const [translated, setTranslated] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setUploadedImage(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleDrop = (e: DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files?.[0]
    if (!file || !file.type.startsWith("image/")) return
    const reader = new FileReader()
    reader.onload = () => setUploadedImage(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleDragOver = (e: DragEvent) => {
    e.preventDefault()
  }

  const clearImage = () => {
    setUploadedImage(null)
    setTranslated(false)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const handleTranslate = async () => {
    if (!uploadedImage || !imageDescription.trim() || !textToTranslate.trim()) return
    setIsTranslating(true)
    setTranslated(false)

    const sourceLabel = TRANSLATE_LANGUAGES.find((l) => l.value === sourceLang)?.label || sourceLang
    const targetLabel = TRANSLATE_LANGUAGES.find((l) => l.value === targetLang)?.label || targetLang

    const prompt = [
      "Translate the text in this product image.",
      "",
      "Image content: " + imageDescription.trim(),
      "Text to translate: " + JSON.stringify(textToTranslate.trim()),
      "Source language: " + sourceLabel,
      "Target language: " + targetLabel,
      "",
      "Requirements:",
      "- Keep the original layout, colors, fonts, background, and overall design exactly the same.",
      "- Only replace the specified text with its translation in the target language.",
      "- Do NOT add new text, elements, or change the image style or composition.",
      "- Preserve branding elements, logos, and color scheme.",
      "- Return the complete translated image at the original resolution.",
    ].join("\n")

    try {
      const blobResp = await fetch(uploadedImage)
      const blob = await blobResp.blob()
      const file = new File([blob], "translate-input.png", { type: "image/png" })

      const { addImageFromFile } = await import("../store")
      await addImageFromFile(file)

      const state = useStore.getState()
      state.setPrompt(prompt)
      const success = await submitTask()
      if (success) {
        setTranslated(true)
      }
    } catch (err) {
      console.error("Translation failed:", err)
    } finally {
      setIsTranslating(false)
    }
  }

  return (
    <section data-no-drag-select className="mt-6 rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-white/[0.08] dark:bg-gray-900">
      <div className="border-b border-gray-200 px-4 py-4 dark:border-white/[0.08] sm:px-5">
        <h3 className="text-base font-bold tracking-tight text-gray-900 dark:text-gray-50">
          图片翻译
        </h3>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          上传产品图片，将图片中的文字翻译为目标语言，保留原始布局和风格
        </p>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        {!uploadedImage ? (
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onClick={() => fileInputRef.current?.click()}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-gray-400 transition hover:border-blue-400 hover:bg-blue-50 dark:border-white/[0.12] dark:bg-gray-950 dark:hover:border-blue-500 dark:hover:bg-blue-500/5"
          >
            <PhotoIcon className="mb-2 h-10 w-10" />
            <span className="text-sm font-medium">点击上传或拖拽图片到此区域</span>
            <span className="mt-1 text-xs">支持 JPG / PNG / WebP</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>
        ) : (
          <div className="relative">
            <img
              src={uploadedImage}
              alt="Uploaded preview"
              className="max-h-80 w-full rounded-xl border border-gray-200 object-contain dark:border-white/[0.08]"
            />
            <button
              type="button"
              onClick={clearImage}
              className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
            {translated && (
              <div className="absolute left-2 top-2 rounded-md bg-green-500/80 px-2 py-1 text-xs font-medium text-white">
                已提交翻译任务 ✓
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">源语言</label>
            <select
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className={FIELD_CLASS}
            >
              {TRANSLATE_LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>{lang.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">目标语言</label>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className={FIELD_CLASS}
            >
              {TRANSLATE_LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>{lang.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
            图片内容描述
          </label>
          <textarea
            value={imageDescription}
            onChange={(e) => setImageDescription(e.target.value)}
            placeholder={"例如：一张白色电子产品包装盒，正面有产品名称和品牌 Logo，底部有产品特点说明文字"}
            className={FIELD_CLASS + " h-20 resize-none"}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400">
            需要翻译的文字内容
          </label>
          <textarea
            value={textToTranslate}
            onChange={(e) => setTextToTranslate(e.target.value)}
            placeholder={"请填写图片中需要翻译的具体文字内容..."}
            className={FIELD_CLASS + " h-20 resize-none"}
          />
        </div>

        <button
          type="button"
          onClick={handleTranslate}
          disabled={!uploadedImage || !imageDescription.trim() || !textToTranslate.trim() || isTranslating}
          className={
            !uploadedImage || !imageDescription.trim() || !textToTranslate.trim() || isTranslating
              ? "inline-flex h-10 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-gray-200 text-sm font-semibold text-gray-400 transition dark:bg-white/[0.06] dark:text-gray-600"
              : "inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 active:bg-blue-800"
          }
        >
          {isTranslating ? (
            <>
              <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              翻译中...
            </>
          ) : (
            "开始翻译"
          )}
        </button>

        {translated && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700 dark:border-emerald-400/20 dark:bg-emerald-400/10 dark:text-emerald-200">
            翻译任务已提交！图片已填入底部输入框，请点击「发送」按钮生成结果。
          </div>
        )}
      </div>
    </section>
  )
}
