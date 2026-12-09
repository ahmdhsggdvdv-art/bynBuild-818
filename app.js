(function () {
  const $ = (id) => document.getElementById(id);
  let cat = null, svc = null;

  $("shopName").textContent = CONFIG.SHOP_NAME;
  $("tagline").textContent = CONFIG.TAGLINE;
  document.title = CONFIG.SHOP_NAME + " — اطلب دلوقتي";
  CONFIG.PAYMENT_METHODS.forEach((m) => $("payment").add(new Option(m, m)));

  // الأقسام
  CONFIG.CATEGORIES.forEach((c) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "cat"; b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", "false");
    b.innerHTML = `<span class="ic">${c.icon}</span><b>${c.name}</b><small>${c.hint}</small>`;
    b.onclick = () => pickCat(c, b);
    $("cats").appendChild(b);
  });

  function pickCat(c, btn) {
    cat = c; svc = null;
    document.querySelectorAll(".cat").forEach((x) => x.setAttribute("aria-checked", x === btn));
    const box = $("services"); box.innerHTML = "";
    c.services.forEach((s) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "svc"; b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", "false");
      b.innerHTML = `<span>${s.name}</span><span class="p">${s.price ? s.price + " " + CONFIG.CURRENCY : "اسأل عن السعر"}</span>`;
      b.onclick = () => pickSvc(s, b);
      box.appendChild(b);
    });
    $("targetText").textContent = c.field.label;
    $("target").placeholder = c.field.placeholder;
    $("servicesSec").hidden = false;
    $("detailsSec").hidden = true; $("bar").hidden = true;
    $("servicesSec").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function pickSvc(s, btn) {
    svc = s;
    document.querySelectorAll(".svc").forEach((x) => x.setAttribute("aria-checked", x === btn));
    $("detailsSec").hidden = false; $("bar").hidden = false;
    updateTotal();
  }

  const qty = () => Math.max(1, Math.min(99, parseInt($("qty").value) || 1));
  function updateTotal() {
    if (!svc) return;
    $("total").textContent = svc.price ? svc.price * qty() + " " + CONFIG.CURRENCY : "حسب الاتفاق";
  }
  $("plus").onclick = () => { $("qty").value = qty() + 1; updateTotal(); };
  $("minus").onclick = () => { $("qty").value = qty() - 1; updateTotal(); };
  $("qty").oninput = updateTotal;

  function showError(msg) { $("error").textContent = msg; $("error").hidden = false; }

  $("orderForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    $("error").hidden = true;
    if (!cat || !svc) return showError("اختار القسم والخدمة الأول.");
    const name = $("name").value.trim(), phone = $("phone").value.trim(), target = $("target").value.trim();
    if (!name) return showError("اكتب اسمك.");
    if (phone.replace(/\D/g, "").length < 10) return showError("اكتب رقم واتساب صحيح.");
    if (!target) return showError("اكتب: " + cat.field.label);

    const orderNo = "ORD-" + new Date().toISOString().slice(2, 10).replace(/-/g, "") + "-" + Math.floor(1000 + Math.random() * 9000);
    const total = svc.price ? svc.price * qty() + " " + CONFIG.CURRENCY : "حسب الاتفاق";
    const lines = [
      `طلب جديد: ${orderNo}`,
      `القسم: ${cat.name}`,
      `الخدمة: ${svc.name}`,
      `العدد: ${qty()}`,
      `الإجمالي: ${total}`,
      `${cat.field.label}: ${target}`,
      `الاسم: ${name}`,
      `الواتساب: ${phone}`,
      $("email").value.trim() ? `الإيميل: ${$("email").value.trim()}` : null,
      `الدفع: ${$("payment").value}`,
      $("notes").value.trim() ? `ملاحظات: ${$("notes").value.trim()}` : null
    ].filter(Boolean);
    const text = lines.join("\n");

    $("submitBtn").disabled = true; $("submitBtn").textContent = "جاري الإرسال...";

    // 1) إرسال الطلب للجيميل
    let emailOk = false;
    try {
      const r = await fetch("https://formsubmit.co/ajax/" + encodeURIComponent(CONFIG.OWNER_EMAIL), {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          _subject: `${orderNo} — ${cat.name} — ${name}`,
          _template: "table", _captcha: "false",
          "رقم الطلب": orderNo, "القسم": cat.name, "الخدمة": svc.name, "العدد": qty(),
          "الإجمالي": total, [cat.field.label]: target, "الاسم": name, "الواتساب": phone,
          "الإيميل": $("email").value.trim() || "-", "الدفع": $("payment").value,
          "ملاحظات": $("notes").value.trim() || "-"
        })
      });
      emailOk = r.ok;
    } catch (_) {}

    // 2) رابط واتساب جاهز برسالة الطلب
    const wa = `https://wa.me/${CONFIG.WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
    $("waBtn").href = wa;
    $("orderNo").textContent = orderNo;
    $("doneMsg").textContent = emailOk
      ? "وصلنا طلبك. اضغط الزر تحت عشان تبعت تفاصيله على واتساب ونبدأ التنفيذ."
      : "اضغط الزر تحت عشان تبعت الطلب على واتساب ونبدأ التنفيذ.";
    $("orderForm").hidden = true; $("done").hidden = false;
    window.scrollTo({ top: 0, behavior: "smooth" });
    window.open(wa, "_blank", "noopener");
  });

  $("again").onclick = () => location.reload();
})();
