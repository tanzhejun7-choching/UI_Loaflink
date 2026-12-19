import React from 'react';

const features = [
  {
    image: 'cat-shorturl.png',
    title: 'Create from a Single URL',
    description: 'Paste a destination and choose a short link, QR code, or barcode. Preview a link with its title, or customize a code with a color, frame, and caption.',
    path: '/create',
    action: 'Open Single URL',
  },
  {
    image: 'cat-bulk-upload-raised-icon.png',
    imageScale: 0.92,
    deepenMascotColors: true,
    title: 'Create a Batch with Bulk Upload',
    description: 'Choose a format, select a CSV or Excel file, or paste URLs separated by commas. Customize the batch and review the rows before creating.',
    path: '/bulk-upload',
    action: 'Open Bulk Upload',
  },
  {
    image: 'cat-comeback.png',
    title: 'Find Your Work in My Loaves',
    description: 'Find your short links, QR codes, and barcodes in My Loaves. Deactivate an item temporarily, or archive it and restore it later.',
    path: '/my-loaves',
    action: 'Open My Loaves',
  },
  {
    image: 'cat-analytics-glasses.png',
    width: 1312,
    height: 1199,
    title: 'See Clicks and Scans in Analytics',
    description: 'Choose a date range to review clicks and scans over time. Use the format views to see which links or codes received the most activity.',
    path: '/analytics',
    action: 'Open Analytics',
  },
  {
    image: 'cat-integrations-wink.png',
    imageScale: 0.85,
    deepenMascotColors: true,
    title: 'Use LoafLink with Other Applications',
    description: 'Try the browser extension with a sample webpage or test a Zapier workflow with a simulated spreadsheet row. Both demos save results in your history.',
    path: '/integrations',
    action: 'Explore Integrations',
  },
  {
    image: 'cat-account-profile-seated.png',
    imageScale: 0.94,
    title: 'Set Up Your Account',
    description: 'Create a test account or try the Google demo. Open Account to save your display name, picture, and personal details in this browser.',
    path: '/account',
    action: 'Open Account',
  },
];

const questions = [
  ['How do test accounts work?', 'Sign up with a username and a test password, or choose Continue with Google (demo) for a sample account. Each account has its own history in this browser. Sign out from Account. Clearing site data removes local accounts and their links.'],
  ['What do the short-link options do?', 'Link title names a link in My Loaves and can be included when sharing. Link ending lets you preview an automatic ending, one based on the title or destination, or a custom ending. The designer shows an example address.'],
  ['What should I put in a bulk upload template?', 'Download the CSV or Excel template under Upload file. Keep the headers and start on row 2. Fill in original_url for each row. Leave other cells blank to use the batch settings, or fill them to set values for individual rows. If you choose custom endings, give each custom short link a unique custom_path.'],
  ['What happens if I upload a URL I’ve used before?', 'Review rows shows active matches for the selected format. Reuse an exact match or replace it. If the settings differ, you can keep both versions when their short link endings are unique. Repeated rows share one result. Download the results CSV to see each address and why a row was reused.'],
  ['Can I paste links without using a spreadsheet?', 'Choose Paste URLs and separate addresses with commas. Spaces around the addresses and empty entries are ignored. Review pasted URLs checks the addresses in your browser. CSV and Excel files are read locally. Review your rows, start the batch, then follow progress or download the results.'],
  ['Where can I see saved resources and their activity?', 'My Loaves is where you can filter short links, QR codes, and barcodes and sort by date or activity. History counts local short-link clicks. The Analytics page uses sample data.'],
  ['What happens when I archive an item?', 'Archived short links stop redirecting. Expand Archived and choose Restore to bring an item back. Codes you already downloaded still work.'],
  ['How is Zapier different from Bulk Upload?', 'Bulk Upload processes a list you submit once. A live Zapier workflow watches a connected app for new records or updates. Google Sheets is one example. Here, Run test simulates a single event in a local sheet.'],
  ['Which integration should I use?', 'Use the browser extension when you want to create a short link, QR code, or barcode for the page you are viewing. Use Zapier when you want another app to trigger creation automatically. Choose Connect, then Allow. In the extension demo, select a sample page and click LoafLink in its toolbar. In the Zapier demo, choose a sheet, map its columns and run a test to fill in the result. Disconnect stops future tests and keeps your history. No installation or external account is needed.'],
  ['Will I be able to share a collection with other people?', 'Shared collections and following are planned. The idea is to let you choose what to share, such as a public collection for your business or a private collection for invited people. Those controls are still in the design stage.'],
];

export function HowItWorks({ follow }) {
  return <>
    <section id="how-it-works" className="guide-heading" aria-labelledby="guide-title">
      <h1 id="guide-title">How It Works</h1>
      <p>
        Create short links, QR codes, and barcodes from a single URL or a batch. Find saved items in <strong>My Loaves</strong>,
        track clicks and scans in <strong>Analytics</strong>, and explore <strong>Integrations</strong> and <strong>Account settings</strong>.
      </p>
    </section>
    <ul className="guide-steps" aria-label="LoafLink features">
      {features.map(({ image, title, description, path, action, width = 1254, height = 1254, imageScale, deepenMascotColors }) => <li className="panel guide-step" key={image}>
        <img className={deepenMascotColors ? 'mascot-home-tones guide-mascot-deeper' : 'mascot-home-tones'}
          src={'/assets/' + image} alt="" width={width} height={height}
          style={imageScale ? { scale: imageScale } : undefined} />
        <h2>{title}</h2>
        <p>{description}</p>
        <a href={path} onClick={event => follow(event, path)}>{action}</a>
      </li>)}
    </ul>
    <section className="panel guide-faq" aria-labelledby="guide-faq-title">
      <h2 id="guide-faq-title">Frequently Asked Questions</h2>
      <div className="guide-faq-grid">
        {questions.map(([question, answer]) => <details key={question}>
          <summary>{question}</summary>
          <p>{answer}</p>
        </details>)}
      </div>
    </section>
  </>;
}
