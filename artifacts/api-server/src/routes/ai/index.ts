import { Router } from "express";
import OpenAI from "openai";

const router = Router();

function getOpenAIClient(): OpenAI | null {
  const baseURL = process.env["AI_INTEGRATIONS_OPENAI_BASE_URL"];
  const integrationKey = process.env["AI_INTEGRATIONS_OPENAI_API_KEY"];
  const directKey = process.env["OPENAI_API_KEY"];

  if (baseURL && integrationKey) {
    return new OpenAI({ baseURL, apiKey: integrationKey });
  }
  if (directKey) {
    return new OpenAI({ apiKey: directKey });
  }
  return null;
}

const AI_UNAVAILABLE_MSG =
  "خدمة الذكاء الاصطناعي غير مفعّلة بعد. يرجى التحقق من رقم الهاتف في إعدادات Replit لتفعيل الخدمة.";

// POST /api/ai/chat — streaming chat with optional image
router.post("/chat", async (req, res) => {
  const openai = getOpenAIClient();

  if (!openai) {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.write(`data: ${JSON.stringify({ content: AI_UNAVAILABLE_MSG })}\n\n`);
    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
    return;
  }

  try {
    const { message, imageBase64, history = [] } = req.body as {
      message: string;
      imageBase64?: string;
      history: Array<{ role: string; content: string }>;
    };

    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    const systemPrompt = `أنت مساعد ذكي متخصص في سوق العقارات السوري. تمتلك خبرة واسعة في:
- أسعار العقارات في مختلف المدن والأحياء السورية (دمشق، حلب، حمص، اللاذقية، طرطوس، حماة وغيرها)
- القوانين والأنظمة العقارية السورية والقانون المدني السوري
- إجراءات البيع والشراء والإيجار وتوثيق العقارات في سوريا
- التقييم العقاري ومعايير السوق السورية الحالية (2024-2025)
- تحليل الفرص الاستثمارية العقارية في سوريا
- إجراءات التسجيل العقاري والتوثيق لدى الجهات المختصة

قدم إجابات دقيقة ومفيدة باللغة العربية. كن مهنياً وودوداً.
إذا أرسل المستخدم صورة عقار، قيّمها وقدم رأيك المهني.
استخدم سعر الصرف الواقعي (حوالي 13000-15000 ليرة/دولار) عند الحديث عن الأسعار.`;

    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: "system", content: systemPrompt },
      ...history.slice(-10).map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ];

    if (imageBase64) {
      messages.push({
        role: "user",
        content: [
          { type: "text", text: message || "ما رأيك في هذا العقار؟ قيّمه لي مهنياً." },
          {
            type: "image_url",
            image_url: { url: `data:image/jpeg;base64,${imageBase64}` },
          },
        ],
      });
    } else {
      messages.push({ role: "user", content: message });
    }

    const stream = await openai.chat.completions.create({
      model: "gpt-4o",
      messages,
      stream: true,
    });

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        res.write(`data: ${JSON.stringify({ content })}\n\n`);
      }
    }

    res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    res.end();
  } catch (error) {
    req.log.error({ error }, "AI chat error");
    if (!res.headersSent) {
      res.status(500).json({ error: "حدث خطأ في معالجة طلبك" });
    } else {
      res.write(`data: ${JSON.stringify({ error: "حدث خطأ في الاتصال بالذكاء الاصطناعي." })}\n\n`);
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    }
  }
});

// POST /api/ai/estimate — property price estimation
router.post("/estimate", async (req, res) => {
  const openai = getOpenAIClient();
  if (!openai) {
    return res.status(503).json({ error: AI_UNAVAILABLE_MSG });
  }

  try {
    const {
      city, neighborhood, propertyType, size,
      rooms, bathrooms, floor, condition, features = [],
    } = req.body as {
      city: string; neighborhood: string; propertyType: string;
      size: number; rooms?: number; bathrooms?: number; floor?: number;
      condition: string; features: string[];
    };

    const propertyTypeAr: Record<string, string> = {
      apartment: "شقة سكنية", villa: "فيلا", store: "محل تجاري",
      land: "أرض", building: "عمارة سكنية", studio: "استديو",
    };
    const conditionAr: Record<string, string> = {
      new: "جديد - لم يسكن", excellent: "ممتاز", good: "جيد",
      fair: "مقبول", needs_renovation: "يحتاج ترميم",
    };
    const featuresAr: Record<string, string> = {
      parking: "موقف سيارة", elevator: "مصعد", garden: "حديقة",
      balcony: "شرفة", ac: "تكييف مركزي", heating: "تدفئة مركزية",
      security: "حراسة أمنية", storage: "مستودع",
    };

    const featuresList = (features as string[]).map((f) => featuresAr[f] || f).join("، ");

    const prompt = `قيّم هذا العقار في السوق العقاري السوري وأعطني تقدير دقيق للسعر:

نوع العقار: ${propertyTypeAr[propertyType] || propertyType}
المدينة: ${city}
الحي/المنطقة: ${neighborhood}
المساحة: ${size} م²
${rooms ? `عدد الغرف: ${rooms}` : ""}
${bathrooms ? `عدد الحمامات: ${bathrooms}` : ""}
${floor !== undefined ? `الطابق: ${floor}` : ""}
الحالة: ${conditionAr[condition] || condition}
${featuresList ? `المميزات: ${featuresList}` : ""}

أعطني إجابة بصيغة JSON صالح فقط (بدون أي نص خارج الـ JSON) بهذا الشكل:
{
  "priceUSD": { "min": number, "max": number, "average": number },
  "priceSYP": { "min": number, "max": number, "average": number },
  "confidence": number (60-95),
  "pricePerSqm": { "usd": number, "syp": number },
  "factors": [
    { "label": "string", "impact": "positive"|"negative"|"neutral", "description": "string" }
  ],
  "recommendation": "string",
  "marketInsight": "string"
}

ملاحظات: أسعار السوق السوري 2024-2025. سعر الصرف: ~13500 ل.س/دولار.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "أنت خبير تقييم عقاري في السوق السوري. أجب بـ JSON صالح فقط." },
        { role: "user", content: prompt },
      ],
    });

    const content = response.choices[0]?.message?.content ?? "{}";
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return res.status(500).json({ error: "تعذر معالجة استجابة التقدير" });

    const estimate = JSON.parse(jsonMatch[0]);
    res.json({ success: true, estimate });
  } catch (error: any) {
    req.log.error({ error, message: error?.message, status: error?.status, code: error?.code }, "AI estimate error");
    res.status(500).json({ error: "حدث خطأ في عملية التخمين.", detail: error?.message });
  }
});

// POST /api/ai/contract — legal contract generation
router.post("/contract", async (req, res) => {
  const openai = getOpenAIClient();
  if (!openai) {
    return res.status(503).json({ error: AI_UNAVAILABLE_MSG });
  }

  try {
    const {
      contractType, sellerName, sellerIdNo, sellerAddress,
      buyerName, buyerIdNo, buyerAddress,
      propertyAddress, propertyArea, propertyType, propertyRegNo,
      price, currency, paymentTerms,
      rentDuration, rentStartDate, additionalClauses, contractDate,
    } = req.body as Record<string, string>;

    const typeMap: Record<string, string> = {
      sale: "عقد بيع عقاري",
      rent: "عقد إيجار",
      preliminary: "عقد بيع ابتدائي (عربون)",
    };

    const party1Label = contractType === "rent" ? "المؤجر" : "البائع";
    const party2Label = contractType === "rent" ? "المستأجر" : "المشتري";

    const prompt = `أنشئ ${typeMap[contractType] || contractType} رسمياً وكاملاً وفق القانون المدني السوري رقم 84 لعام 1949 وتعديلاته.

الطرف الأول (${party1Label}): ${sellerName}، رقم الهوية: ${sellerIdNo || "غير محدد"}، العنوان: ${sellerAddress || "غير محدد"}
الطرف الثاني (${party2Label}): ${buyerName}، رقم الهوية: ${buyerIdNo || "غير محدد"}، العنوان: ${buyerAddress || "غير محدد"}
العقار: ${propertyType} في ${propertyAddress}، المساحة: ${propertyArea || "غير محددة"} م²، رقم السجل: ${propertyRegNo || "غير محدد"}
المبلغ: ${price} ${currency} — شروط الدفع: ${paymentTerms || "دفعة واحدة"}
${contractType === "rent" ? `مدة الإيجار: ${rentDuration || "سنة"}، تاريخ البداية: ${rentStartDate || "غير محدد"}` : ""}
${additionalClauses ? `شروط إضافية: ${additionalClauses}` : ""}
تاريخ العقد: ${contractDate}

يجب أن يتضمن: بسملة وديباجة، تعريف الأطراف، موضوع العقد، الثمن وشروطه، إقرارات وضمانات، التزامات الطرفين، بنود الإنهاء والنزاعات، الاختصاص القضائي السوري، خانة التوقيع.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: "أنت محامٍ سوري متخصص في القانون العقاري. تصيغ عقوداً قانونية رسمية وكاملة." },
        { role: "user", content: prompt },
      ],
    });

    const contract = response.choices[0]?.message?.content ?? "";
    res.json({ success: true, contract });
  } catch (error) {
    req.log.error({ error }, "AI contract error");
    res.status(500).json({ error: "حدث خطأ في صياغة العقد. يرجى المحاولة مرة أخرى." });
  }
});

export default router;
