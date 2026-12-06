import { product, site } from "@/config/product";

export const homepageFaqs = [
  {
    q: "Can Cleanora organize my Downloads folder automatically?",
    a: "Yes. Choose Downloads or another Windows folder. Cleanora suggests folders automatically from file names, types and dates. Check the preview, then approve the files you want to move.",
  },
  {
    q: "Does Cleanora upload my files?",
    a: "No. Cleanora's organization workflow analyzes supported files locally on your computer instead of uploading them to a cloud organizer.",
  },
  {
    q: "Can I preview changes before files move?",
    a: "Yes. Cleanora shows proposed category folders, exact destination paths, and conflicts before applying changes.",
  },
  {
    q: "Can I undo changes?",
    a: "Yes. Cleanora records completed moves locally and can undo a successful move after you confirm. It checks for conflicts before restoring files. Keep a backup before organizing a large folder.",
  },
  {
    q: "Does it require a subscription?",
    a: `No. Cleanora is offered as a one-time ${product.price.display} purchase rather than a recurring subscription.`,
  },
  {
    q: "Which operating systems are supported?",
    a: "Cleanora supports Windows 10 and Windows 11.",
  },
  {
    q: "What kinds of files can it organize?",
    a: `Cleanora can plan moves for formats including ${Object.values(product.supportedFileTypes).flat().join(", ")}. Classification uses filenames, extensions, dates and metadata; recognizing a PDF or ZIP does not mean its contents are read. Review the proposed destinations and conflicts before applying moves.`,
  },
  {
    q: "Does Cleanora read PDF contents or use document-content AI?",
    a: "No. Cleanora organizes files from names, extensions, dates and metadata. It does not read the contents of PDFs or other documents. Foldora is the Computora product for supported file-content analysis and renaming suggestions.",
  },
  {
    q: "How is Cleanora different from Windows sorting or disk cleanup?",
    a: "File Explorer sorting changes the view, while Storage Sense removes eligible files to free space. Cleanora proposes physical folder moves from filenames, extensions, dates, and metadata, then shows destinations and conflicts before you approve them. It does not delete duplicates or read document contents. Use Foldora if you need supported file-content analysis.",
  },
  {
    q: "Does it work without internet?",
    a: "Scanning, classification, preview, and audit history work locally. Internet access is needed to download the app and activate or revalidate a license.",
  },
  {
    q: "How do I install it?",
    a: "Use the official purchase links on this page and follow the download and license instructions for your order. Start with a copied or noncritical folder and review the proposed destinations before applying moves. Ask support if download or activation instructions are missing.",
  },
  {
    q: "What happens if it does not work on my device?",
    a: `Check the installation and troubleshooting pages, then contact ${site.supportEmail} with your Windows version, downloaded filename, and exact error message if the problem continues.`,
  },
];


export const homepageHelpLinks = [
  { href: "/docs/supported-file-types/", label: "Supported formats and analysis limits" },
  { href: "/docs/how-it-works/", label: "Review workflow" },
  { href: "/docs/privacy/", label: "Local processing and licensing" },
];
