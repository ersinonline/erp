// Utility to clean HTML
export const sanitizeHtml = (html) => {
    if (!html) return "";
    // Basic stripping of scripts and dangerous tags
    // For a real app, use DOMPurify
    return html.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/gm, "")
               .replace(/on\w+="[^"]*"/g, "");
};

const mapYenitoptanci = (item) => {
    const text = (field) => item.querySelector(field)?.textContent || "";
    // Helper for CDATA
    const cdata = (field) => {
        const node = item.querySelector(field);
        return node ? (node.textContent || "").trim() : "";
    }

    return {
        sku: text("StockCode"),
        name: text("Name"),
        categoryPath: text("CategoryBreadCrumb"),
        stock: parseInt(text("StockAmount") || "0", 10),
        currency: text("CurrencyCode"),
        brand: text("Brand"),
        salePrice: parseFloat(text("PriceInclusiveVat") || "0"),
        gtin: text("Gtin"),
        taxRate: parseFloat(text("VatRate") || "0"),
        images: [
            text("Image1"), text("Image2"), text("Image3")
        ].filter(Boolean),
        descriptionHtml: sanitizeHtml(cdata("Description")),
        supplier: text("Supplier"),
        externalId: text("Id"),
        source: "yenitoptanci"
    };
};

const mapColezium = (item) => {
    const text = (field) => item.querySelector(field)?.textContent || "";

    // Variants logic
    const variants = Array.from(item.querySelectorAll("Variants Variant")).map(v => ({
        variantCode: v.querySelector("VariantCode")?.textContent,
        quantity: parseInt(v.querySelector("VariantQuantity")?.textContent || "0"),
        price: parseFloat(v.querySelector("VariantPrice")?.textContent || "0"),
        name: v.querySelector("VariantName")?.textContent,
        value: v.querySelector("VariantValue")?.textContent
    }));

    return {
        sku: text("ProductCode"),
        barcode: text("Barcode"),
        name: text("ProductName"),
        descriptionHtml: sanitizeHtml(text("Description")),
        stock: parseInt(text("Quantity") || "0", 10), // Base stock
        salePrice: parseFloat(text("Price") || "0"),
        taxRate: parseFloat(text("TaxRate") || "0"),
        brand: text("Brand"),
        currency: text("Currency"),
        images: [text("Image")].filter(Boolean),
        category: text("Category"), // or Categories
        variants: variants,
        source: "colezium"
    };
};

const mapHepsicdn = (item) => {
    const text = (field) => item.querySelector(field)?.textContent || "";

    // Images image_1 to image_n
    const images = [];
    let i = 1;
    while(item.querySelector(`image_${i}`)) {
        images.push(text(`image_${i}`));
        i++;
    }

    return {
        sku: text("stock_code"),
        barcode: text("barcode"),
        name: text("title"),
        brand: text("brand"),
        stock: parseInt(text("stock") || "0", 10),
        salePrice: parseFloat(text("sale_price") || "0"),
        currency: text("currency"),
        taxRate: parseFloat(text("tax") || "0"),
        descriptionHtml: sanitizeHtml(text("description")),
        images: images,
        categoryPath: text("category"), // + main/sub logic if needed
        source: "hepsicdn"
    };
};

export const parseXML = (xmlString, type) => {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xmlString, "text/xml");

    let items = [];
    let mapper = null;

    if (type === "yenitoptanci") {
        // Assuming root/product structure, adjust selector as needed based on real XML
        items = Array.from(xmlDoc.querySelectorAll("Product")); // Generic guess
        if (items.length === 0) items = Array.from(xmlDoc.querySelectorAll("item"));
        mapper = mapYenitoptanci;
    } else if (type === "colezium") {
        items = Array.from(xmlDoc.querySelectorAll("Product"));
        mapper = mapColezium;
    } else if (type === "hepsicdn") {
        items = Array.from(xmlDoc.querySelectorAll("item")); // common feed structure
        if (items.length === 0) items = Array.from(xmlDoc.querySelectorAll("product"));
        mapper = mapHepsicdn;
    }

    if (!mapper) return [];

    return items.map(mapper);
};
