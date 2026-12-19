export const kinds = {
  url: {
    label: "Short link",
    list: "shorturls",
    id: "shortlink_id",
    count: "clicks",
  },
  qrcode: {
    label: "QR code",
    list: "qrcodes",
    id: "qrcode_id",
    count: "scans",
  },
  barcode: {
    label: "Barcode",
    list: "barcodes",
    id: "barcode_id",
    count: "scans",
  },
};

export const creationPaths = {
  url: { single: "/create", bulk: "/bulk-upload", label: "Short Link" },
  qrcode: { single: "/create/qr-code", bulk: "/create/qr-code/bulk", label: "QR Code" },
  barcode: { single: "/create/barcode", bulk: "/create/barcode/bulk", label: "Barcode" },
};

export const historyPaths = {
  url: "/my-loaves/short-links",
  qrcode: "/my-loaves/qr-codes",
  barcode: "/my-loaves/barcodes",
};
