
(() => {
"use strict";

const previewMode = new URLSearchParams(location.search).get("preview") === "1";

const demoProducts = [
  {id:"demo-1",name:"Ceramic Table Vase",price:799,category:"Home Decor",description:"A warm, minimal accent for your favourite corner.",image_url:"https://images.unsplash.com/photo-1578500494198-246f612d3b3d?auto=format&fit=crop&w=900&q=85"},
  {id:"demo-2",name:"Sculptural Table Lamp",price:1499,category:"Lighting",description:"Soft ambient lighting for calm evenings.",image_url:"https://images.unsplash.com/photo-1507464398642-5c0e6e7e4c1b?auto=format&fit=crop&w=900&q=85"},
  {id:"demo-3",name:"Decor Accent Bowl",price:649,category:"Home Decor",description:"A simple statement piece for shelves and tables.",image_url:"https://images.unsplash.com/photo-1610701596007-11502861dcfa?auto=format&fit=crop&w=900&q=85"},
  {id:"demo-4",name:"Woven Cushion Cover",price:499,category:"Soft Furnishings",description:"Texture and comfort for your living space.",image_url:"https://images.unsplash.com/photo-1584100936595-c0654b55a2e2?auto=format&fit=crop&w=900&q=85"}
];

const cfg = window.VASTU_CONFIG || {};
const configured = cfg.SUPABASE_URL?.startsWith("https://") &&
  cfg.SUPABASE_ANON_KEY &&
  cfg.SUPABASE_ANON_KEY !== "PASTE_SUPABASE_ANON_PUBLIC_KEY";

const sb = configured && window.supabase
  ? window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY)
  : null;

let products = [];
let settings = {whatsapp:"",email:"",cod_enabled:true,online_enabled:false};
let cart = [];

const $ = s => document.querySelector(s);
const money = n => "₹" + Number(n || 0).toLocaleString("en-IN");

function toast(message) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  setTimeout(() => el.classList.remove("show"),2600);
}

function modal(id,on=true) {
  const el = document.getElementById(id);
  if (el) el.classList.toggle("open",on);
}

function escapeHtml(value="") {
  return String(value).replace(/[&<>"']/g,c=>({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
}

function setAdminMessage(message) {
  const el = $("#adminMsg");
  if (el) el.textContent = message;
}

function getProductMedia(product) {
  const media = Array.isArray(product.media) ? product.media : [];
  const photos = media.filter(x=>x.media_type==="image");
  const videos = media.filter(x=>x.media_type==="video");

  if (product.image_url && !photos.some(x=>x.media_url===product.image_url)) {
    photos.unshift({
      id:"legacy-"+product.id,
      media_type:"image",
      media_url:product.image_url,
      legacy:true
    });
  }
  return {photos,videos};
}

async function load() {
  if (previewMode) {
    products = demoProducts;
    settings = {whatsapp:"",email:"",cod_enabled:false,online_enabled:false};
    renderProducts();
    renderCategories();
    renderContact();
    document.title = "VASTU | Store Preview";
    const note = document.createElement("div");
    note.className = "preview-note";
    note.textContent = "PREVIEW MODE — sample products and prices only. Orders and admin are not connected.";
    document.body.prepend(note);
    return;
  }

  if (!sb) {
    $("#products").innerHTML =
      '<div class="empty">Website setup pending: connect the store database.</div>';
    return;
  }

  try {
    const [p,s,m] = await Promise.all([
      sb.from("products").select("*").eq("active",true).order("created_at",{ascending:false}),
      sb.from("store_settings").select("*").eq("id",1).maybeSingle(),
      sb.from("product_media").select("*").order("sort_order",{ascending:true})
    ]);

    if (p.error) {
      $("#products").innerHTML = '<div class="empty">Products load nahi hue. Database setup check karein.</div>';
      return;
    }

    if (m.error) {
      $("#products").innerHTML = '<div class="empty">Product media load nahi hua. Supabase Data API mein product_media expose karein.</div>';
      return;
    }

    products = p.data || [];
    const mediaRows = m.data || [];

    products.forEach(product => {
      product.media = mediaRows.filter(x=>String(x.product_id)===String(product.id));
    });

    if (s.data) settings = s.data;

    renderProducts();
    renderCategories();
    renderContact();
  } catch (error) {
    console.error(error);
    $("#products").innerHTML = '<div class="empty">Store load nahi hua. Internet aur database check karein.</div>';
  }
}

function renderContact() {
  const n = settings.whatsapp || "";
  $("#footerPhone").textContent = n || "Contact details coming soon";
  $("#waLink").href = n ? "https://wa.me/"+n.replace(/\D/g,"") : "#";
  $("#waLink").style.pointerEvents = n ? "auto" : "none";
}

function renderCategories() {
  const old = $("#category").value;
  const cats = [...new Set(products.map(p=>p.category).filter(Boolean))];
  $("#category").innerHTML =
    '<option value="">All categories</option>' +
    cats.map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
  $("#category").value = old;
}

function renderProducts() {
  const q = $("#search").value.toLowerCase();
  const c = $("#category").value;

  const items = products.filter(p =>
    (!c || p.category===c) &&
    (`${p.name} ${p.description||""} ${p.category||""}`).toLowerCase().includes(q)
  );

  $("#products").innerHTML = items.length ? items.map(p => {
    const media = getProductMedia(p);
    const firstImage = media.photos[0]?.media_url || "";
    const mediaCount = media.photos.length + media.videos.length;

    return `
      <article class="product">
        <img src="${escapeHtml(firstImage)}" alt="${escapeHtml(p.name)}"
          onerror="this.style.visibility='hidden'">
        <h3>${escapeHtml(p.name)}</h3>
        <p>${escapeHtml(p.description||p.category||"")}</p>
        <div class="product-foot">
          <b>${money(p.price)}</b>
          <button data-add="${escapeHtml(p.id)}">Add to cart</button>
        </div>
        <button class="view-product" data-view="${escapeHtml(p.id)}">
          View details${mediaCount ? " · "+mediaCount+" media" : ""}
        </button>
      </article>`;
  }).join("") : '<div class="empty">Abhi products available nahi hain.</div>';
}

function openProductDetails(id) {
  const p = products.find(x=>String(x.id)===String(id));
  if (!p) return;

  const media = getProductMedia(p);
  const gallery = [
    ...media.photos.map(x=>`
      <img class="detail-photo" src="${escapeHtml(x.media_url)}"
        alt="${escapeHtml(p.name)}" loading="lazy">`),
    ...media.videos.map(x=>`
      <video class="detail-video" controls playsinline preload="metadata">
        <source src="${escapeHtml(x.media_url)}">
        Your browser does not support video.
      </video>`)
  ].join("");

  $("#productDetailContent").innerHTML = `
    <h2>${escapeHtml(p.name)}</h2>
    <b class="detail-price">${money(p.price)}</b>
    <p>${escapeHtml(p.description||"")}</p>
    <div class="detail-gallery">
      ${gallery || '<p class="muted">No additional photos or videos.</p>'}
    </div>
    <button class="btn full" data-detail-add="${escapeHtml(p.id)}">Add to cart</button>
  `;
  modal("productDetailModal");
}

function renderCart() {
  const count = cart.reduce((a,x)=>a+x.qty,0);
  $("#cartCount").textContent = count;

  $("#cartItems").innerHTML = cart.length ? cart.map(x=>`
    <div class="cart-row">
      <div><b>${escapeHtml(x.name)}</b><br>${money(x.price)} × ${x.qty}</div>
      <div><b>${money(x.price*x.qty)}</b><br>
        <button data-remove="${escapeHtml(x.id)}">Remove</button>
      </div>
    </div>`).join("") : '<p class="muted">Your cart is empty.</p>';

  $("#cartTotal").textContent = money(cart.reduce((a,x)=>a+x.price*x.qty,0));
  $("#checkoutOpen").disabled = !cart.length;
}

function addToCart(id) {
  const p = products.find(x=>String(x.id)===String(id));
  if (!p) return;
  const existing = cart.find(x=>String(x.id)===String(id));
  existing ? existing.qty++ : cart.push({...p,qty:1});
  renderCart();
  toast("Added to cart");
}

$("#products").addEventListener("click",e=>{
  if (e.target.dataset.add) addToCart(e.target.dataset.add);
  if (e.target.dataset.view) openProductDetails(e.target.dataset.view);
});

$("#productDetailContent").addEventListener("click",e=>{
  if (e.target.dataset.detailAdd) {
    addToCart(e.target.dataset.detailAdd);
    modal("productDetailModal",false);
  }
});

$("#cartItems").addEventListener("click",e=>{
  if (e.target.dataset.remove) {
    cart = cart.filter(x=>String(x.id)!==e.target.dataset.remove);
    renderCart();
  }
});

$("#search").addEventListener("input",renderProducts);
$("#category").addEventListener("change",renderProducts);

$("#cartOpen").onclick=()=>{
  $("#cartDrawer").classList.add("open");
  renderCart();
};
$("#cartClose").onclick=()=>$("#cartDrawer").classList.remove("open");

$("#checkoutOpen").onclick=()=>{
  if (previewMode) {
    toast("Preview only — orders are not connected yet");
    return;
  }
  if (!settings.cod_enabled) {
    toast("Checkout abhi available nahi hai");
    return;
  }
  $("#cartDrawer").classList.remove("open");
  modal("checkoutModal");
};

document.querySelectorAll("[data-close]").forEach(b=>{
  b.onclick=()=>modal(b.dataset.close,false);
});

$("#checkoutForm").onsubmit=async e=>{
  e.preventDefault();
  if (!sb) {
    toast("Website setup pending");
    return;
  }
  if (!cart.length) return;

  const f = new FormData(e.target);
  const payload = {
    customer_name:f.get("name"),
    phone:f.get("phone"),
    address:f.get("address"),
    payment_method:"cod",
    items:cart.map(x=>({
      product_id:x.id,name:x.name,price:x.price,quantity:x.qty
    })),
    total:cart.reduce((a,x)=>a+x.price*x.qty,0),
    status:"new"
  };

  const r = await sb.from("orders").insert(payload);
  if (r.error) {
    $("#checkoutMsg").textContent="Order place nahi hua. Please contact store.";
    return;
  }

  cart=[];
  renderCart();
  e.target.reset();
  $("#checkoutMsg").textContent="Thank you! Your order request has been received.";
  toast("Order received");
  setTimeout(()=>modal("checkoutModal",false),1800);
};

$("#adminShortcut").onclick=()=>{
  if (previewMode) {
    toast("Admin panel activates after secure setup");
    return;
  }
  modal("adminModal");
};

$("#loginForm").onsubmit=async e=>{
  e.preventDefault();
  if (!sb) {
    $("#adminMsg").textContent="Supabase setup pending.";
    return;
  }

  const f = new FormData(e.target);
  const r = await sb.auth.signInWithPassword({
    email:f.get("email"),
    password:f.get("password")
  });

  if (r.error) {
    $("#adminMsg").textContent="Login failed. Details check karein.";
    return;
  }
  await showAdmin(r.data.user);
};

async function showAdmin(user) {
  const {data,error} = await sb.from("admins")
    .select("user_id").eq("user_id",user.id).maybeSingle();

  if (error || !data) {
    await sb.auth.signOut();
    $("#adminMsg").textContent="This account is not an authorised store admin.";
    return;
  }

  $("#adminLogin").hidden=true;
  $("#adminPanel").hidden=false;
  $("#adminEmail").textContent=user.email;

  await Promise.all([adminProducts(),adminOrders(),adminSettings()]);
}

sb?.auth.getSession().then(({data})=>{
  if (data.session) showAdmin(data.session.user);
});

$("#logout").onclick=async()=>{
  await sb.auth.signOut();
  $("#adminPanel").hidden=true;
  $("#adminLogin").hidden=false;
};

async function adminProducts() {
  const [p,m] = await Promise.all([
    sb.from("products").select("*").order("created_at",{ascending:false}),
    sb.from("product_media").select("*").order("sort_order",{ascending:true})
  ]);

  if (p.error || m.error) {
    $("#adminProducts").innerHTML="Could not load products or product media. Check Data API exposure.";
    return;
  }

  const rows = p.data || [];
  rows.forEach(product=>{
    product.media=(m.data||[]).filter(x=>String(x.product_id)===String(product.id));
  });

  $("#adminProducts").innerHTML=rows.map(p=>`
    <div class="admin-item">
      <span>
        <b>${escapeHtml(p.name)}</b> — ${money(p.price)}
        · ${p.active?"Visible":"Hidden"}
        · ${getProductMedia(p).photos.length} photos
        · ${getProductMedia(p).videos.length} videos
      </span>
      <span>
        <button data-edit="${escapeHtml(p.id)}">Edit</button>
        <button data-del="${escapeHtml(p.id)}">Delete</button>
      </span>
    </div>
  `).join("") || "No products yet.";

  products = rows.filter(p=>p.active);
  renderProducts();
  renderCategories();
}

async function removeStoredMedia(item) {
  if (!item || item.legacy) return;

  const bucket = item.media_type==="video" ? "product-videos" : "product-images";
  const marker = `/storage/v1/object/public/${bucket}/`;
  const position = item.media_url.indexOf(marker);
  if (position < 0) return;

  const path = decodeURIComponent(item.media_url.slice(position+marker.length));
  await sb.storage.from(bucket).remove([path]);
}

async function renderExistingMedia(productId) {
  const container = $("#existingMedia");
  if (!container) return;

  const {data,error}=await sb.from("product_media")
    .select("*").eq("product_id",productId)
    .order("sort_order",{ascending:true});

  if (error) {
    container.textContent="Could not load existing media.";
    return;
  }

  const product = products.find(x=>String(x.id)===String(productId));
  const rows = data || [];

  if (product?.image_url && !rows.some(x=>x.media_url===product.image_url)) {
    rows.unshift({
      id:"legacy-"+product.id,
      media_type:"image",
      media_url:product.image_url,
      legacy:true
    });
  }

  container.innerHTML = rows.length ? rows.map(x=>`
    <div class="media-admin-item">
      ${x.media_type==="video"
        ? `<video src="${escapeHtml(x.media_url)}" controls playsinline></video>`
        : `<img src="${escapeHtml(x.media_url)}" alt="Product media">`
      }
      <span>${x.media_type==="video"?"Video":"Photo"}${x.legacy?" · Main product photo":""}</span>
      ${x.legacy
        ? '<small>Old photo — kept safely</small>'
        : `<button type="button" data-media-delete="${escapeHtml(x.id)}">Remove</button>`
      }
    </div>
  `).join("") : '<p class="muted">No additional media uploaded yet.</p>';
}

$("#existingMedia").addEventListener("click",async e=>{
  const id=e.target.dataset.mediaDelete;
  if (!id) return;
  if (!confirm("Remove this photo or video?")) return;

  const {data,error}=await sb.from("product_media")
    .select("*").eq("id",id).single();

  if (error || !data) {
    setAdminMessage("Media could not be found.");
    return;
  }

  const removed=await sb.from("product_media").delete().eq("id",id);
  if (removed.error) {
    setAdminMessage("Media delete failed.");
    return;
  }

  await removeStoredMedia(data);
  await renderExistingMedia($("#productForm").elements.id.value);
  await adminProducts();
  await load();
  setAdminMessage("Media removed.");
});

$("#adminProducts").addEventListener("click",async e=>{
  const id=e.target.dataset.edit || e.target.dataset.del;
  if (!id) return;

  if (e.target.dataset.del) {
    if (!confirm("Delete this product?")) return;
    const r=await sb.from("products").delete().eq("id",id);
    if (r.error) {
      setAdminMessage("Product delete failed.");
      return;
    }
    await adminProducts();
    await load();
    return;
  }

  const result=await sb.from("products").select("*").eq("id",id).single();
  const p=result.data;
  if (result.error || !p) return;

  const f=$("#productForm");
  ["id","name","price","category","image_url","description","active"].forEach(k=>{
    if (f.elements[k].type==="checkbox") f.elements[k].checked=!!p[k];
    else if (k!=="image_url") f.elements[k].value=p[k]??"";
  });

  f.elements.photo_files.value="";
  f.elements.video_files.value="";
  await renderExistingMedia(id);
  $("#productFormTitle").textContent="Edit product";
  $("#manageProducts").scrollIntoView({behavior:"smooth"});
});

$("#cancelEdit").onclick=()=>{
  $("#productForm").reset();
  $("#existingMedia").innerHTML="";
  $("#productFormTitle").textContent="Add product";
};

function safeExtension(file) {
  const ext=(file.name.split(".").pop()||"").toLowerCase().replace(/[^a-z0-9]/g,"");
  return ext || (file.type==="video/webm"?"webm":file.type==="video/mp4"?"mp4":"jpg");
}

async function uploadFile(bucket,file) {
  const path=`${crypto.randomUUID()}.${safeExtension(file)}`;
  const result=await sb.storage.from(bucket).upload(path,file,{
    upsert:false,
    contentType:file.type || undefined
  });
  if (result.error) throw result.error;

  return sb.storage.from(bucket).getPublicUrl(path).data.publicUrl;
}

async function saveMediaFiles(productId,photoFiles,videoFiles) {
  const records=[];
  let order=0;

  for (const file of photoFiles) {
    if (!file.type.startsWith("image/")) throw new Error("Please select image files only in Photos.");
    if (file.size>5*1024*1024) throw new Error("Each photo must be 5 MB or smaller.");

    const url=await uploadFile("product-images",file);
    records.push({
      product_id:productId,
      media_type:"image",
      media_url:url,
      sort_order:order++
    });
  }

  for (const file of videoFiles) {
    if (!["video/mp4","video/webm"].includes(file.type)) {
      throw new Error("Videos must be MP4 or WebM format.");
    }
    if (file.size>50*1024*1024) throw new Error("Each video must be 50 MB or smaller.");

    const url=await uploadFile("product-videos",file);
    records.push({
      product_id:productId,
      media_type:"video",
      media_url:url,
      sort_order:order++
    });
  }

  if (records.length) {
    const result=await sb.from("product_media").insert(records);
    if (result.error) throw result.error;
  }

  return records;
}

$("#productForm").onsubmit=async e=>{
  e.preventDefault();
  if (!sb) return;

  const f=e.target;
  const form=new FormData(f);
  const id=form.get("id");
  const photoFiles=Array.from(f.elements.photo_files.files || []);
  const videoFiles=Array.from(f.elements.video_files.files || []);

  const existingResult=id
    ? await sb.from("products").select("image_url").eq("id",id).single()
    : {data:{image_url:null},error:null};

  if (existingResult.error) {
    setAdminMessage("Could not load the existing product.");
    return;
  }

  const v={
    name:form.get("name"),
    price:Number(form.get("price")),
    category:form.get("category"),
    image_url:existingResult.data.image_url || null,
    description:form.get("description") || "",
    active:f.elements.active.checked
  };

  setAdminMessage("Saving product...");

  const saved=id
    ? await sb.from("products").update(v).eq("id",id).select().single()
    : await sb.from("products").insert(v).select().single();

  if (saved.error || !saved.data) {
    setAdminMessage("Product save failed. Check fields and database policies.");
    return;
  }

  const product=saved.data;

  try {
    const uploaded=await saveMediaFiles(product.id,photoFiles,videoFiles);

    // Set the first uploaded photo as the main product photo,
    // without replacing an existing photo when editing.
    if (!v.image_url) {
      const firstPhoto=uploaded.find(x=>x.media_type==="image");
      if (firstPhoto) {
        const update=await sb.from("products")
          .update({image_url:firstPhoto.media_url})
          .eq("id",product.id);
        if (update.error) throw update.error;
      }
    }

    setAdminMessage("Product and media saved successfully.");
    f.reset();
    $("#existingMedia").innerHTML="";
    $("#productFormTitle").textContent="Add product";
    await Promise.all([adminProducts(),load()]);
  } catch (error) {
    console.error(error);
    setAdminMessage("Product saved, but some media could not be uploaded: "+(error.message||"Please retry."));
    await Promise.all([adminProducts(),load()]);
  }
};

async function adminOrders() {
  const {data,error}=await sb.from("orders")
    .select("*").order("created_at",{ascending:false}).limit(100);

  $("#adminOrders").innerHTML=error ? "Could not load orders." :
    (data||[]).map(o=>`
      <div class="order-item">
        <div>
          <b>${escapeHtml(o.customer_name)}</b> · ${money(o.total)}<br>
          ${escapeHtml(o.phone)} · ${escapeHtml(o.status)}<br>
          <span class="muted">${escapeHtml(o.address)}</span>
        </div>
        <button data-status="${escapeHtml(o.id)}">Mark processed</button>
      </div>
    `).join("") || "No orders yet.";
}

$("#adminOrders").addEventListener("click",async e=>{
  if (!e.target.dataset.status) return;
  const r=await sb.from("orders").update({status:"processing"})
    .eq("id",e.target.dataset.status);
  if (r.error) setAdminMessage("Order update failed.");
  else await adminOrders();
});

async function adminSettings() {
  const {data}=await sb.from("store_settings").select("*").eq("id",1).single();
  if (!data) return;

  const f=$("#settingsForm");
  f.elements.whatsapp.value=data.whatsapp||"";
  f.elements.email.value=data.email||"";
  f.elements.cod_enabled.checked=!!data.cod_enabled;
  f.elements.online_enabled.checked=!!data.online_enabled;
}

$("#settingsForm").onsubmit=async e=>{
  e.preventDefault();
  const f=e.target;
  const v={
    whatsapp:f.elements.whatsapp.value,
    email:f.elements.email.value,
    cod_enabled:f.elements.cod_enabled.checked,
    online_enabled:false
  };

  const r=await sb.from("store_settings").update(v).eq("id",1);
  setAdminMessage(r.error?"Settings save failed.":"Settings saved.");

  if (!r.error) {
    await load();
    toast("Settings updated");
  }
};

document.querySelectorAll(".tab").forEach(b=>{
  b.onclick=()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.toggle("active",x===b));
    ["manageProducts","manageOrders","manageSettings"].forEach(id=>{
      $("#"+id).hidden=id!==b.dataset.tab;
    });
  };
});

load();

})();
