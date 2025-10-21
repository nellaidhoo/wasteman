import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { Bill, Subscription } from '../types';
import { format } from 'date-fns';

export const generateBillPDF = (bill: Bill, subscription: Subscription) => {
  const doc = new jsPDF();

  doc.setFillColor(22, 163, 74);
  doc.rect(0, 0, 210, 40, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(24);
  doc.setFont('helvetica', 'bold');
  doc.text('NELLAIDHOO', 105, 15, { align: 'center' });

  doc.setFontSize(16);
  doc.text('Waste Management System', 105, 25, { align: 'center' });

  doc.setFontSize(12);
  doc.text('Monthly Service Invoice', 105, 33, { align: 'center' });

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(10);
  doc.text('Nellaidhoo Council', 15, 50);
  doc.text('Waste Management Department', 15, 55);
  doc.text('Nellaidhoo, Maldives', 15, 60);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('INVOICE', 195, 50, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`Date: ${format(new Date(bill.billing_date), 'MMM dd, yyyy')}`, 195, 55, { align: 'right' });
  doc.text(`Invoice #: ${bill.id.substring(0, 8).toUpperCase()}`, 195, 60, { align: 'right' });

  doc.setDrawColor(200, 200, 200);
  doc.line(15, 68, 195, 68);

  doc.setFontSize(11);
  doc.setFont('helvetica', 'bold');
  doc.text('BILL TO:', 15, 78);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(subscription.full_name, 15, 85);
  doc.text(subscription.house_name, 15, 90);
  doc.text(subscription.address, 15, 95);
  doc.text(`Email: ${subscription.email}`, 15, 100);
  doc.text(`Phone: ${subscription.contact_number}`, 15, 105);

  const clientTypeBadges: { [key: string]: string } = {
    household: 'Household',
    business: 'Business',
    institution: 'Institution'
  };
  doc.text(`Type: ${clientTypeBadges[subscription.client_type]}`, 15, 110);

  autoTable(doc, {
    startY: 120,
    head: [['Description', 'Period', 'Amount (MVR)']],
    body: [
      [
        'Waste Collection Service',
        format(new Date(bill.billing_month), 'MMMM yyyy'),
        `${Number(bill.amount).toFixed(2)}`
      ],
      ...(bill.penalty_amount > 0 ? [[
        'Late Payment Penalty',
        '-',
        `${Number(bill.penalty_amount).toFixed(2)}`
      ]] : [])
    ],
    theme: 'grid',
    headStyles: {
      fillColor: [22, 163, 74],
      fontSize: 10,
      fontStyle: 'bold',
      halign: 'center'
    },
    bodyStyles: {
      fontSize: 10
    },
    columnStyles: {
      0: { cellWidth: 100 },
      1: { cellWidth: 50, halign: 'center' },
      2: { cellWidth: 35, halign: 'right' }
    }
  });

  const finalY = (doc as any).lastAutoTable.finalY + 10;

  doc.setDrawColor(22, 163, 74);
  doc.setLineWidth(0.5);
  doc.line(130, finalY, 195, finalY);

  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text('TOTAL AMOUNT DUE:', 130, finalY + 8);
  doc.setTextColor(22, 163, 74);
  doc.setFontSize(16);
  doc.text(`MVR ${Number(bill.total_amount || bill.amount).toFixed(2)}`, 195, finalY + 8, { align: 'right' });

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');

  if (bill.due_date) {
    doc.text(`Due Date: ${format(new Date(bill.due_date), 'MMMM dd, yyyy')}`, 130, finalY + 15);
  }

  if (bill.payment_status === 'paid' && bill.paid_date) {
    doc.setTextColor(22, 163, 74);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('✓ PAID', 130, finalY + 22);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(`Paid on: ${format(new Date(bill.paid_date), 'MMM dd, yyyy')}`, 130, finalY + 28);
  } else if (bill.is_overdue) {
    doc.setTextColor(220, 38, 38);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('⚠ OVERDUE', 130, finalY + 22);
  }

  doc.setTextColor(100, 100, 100);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'italic');
  const footerY = 270;
  doc.text('Thank you for your cooperation in keeping Nellaidhoo clean.', 105, footerY, { align: 'center' });
  doc.text('For inquiries, please contact the Nellaidhoo Council Waste Management Department.', 105, footerY + 5, { align: 'center' });

  doc.setDrawColor(200, 200, 200);
  doc.line(15, footerY + 10, 195, footerY + 10);

  doc.setFontSize(7);
  doc.text(`Generated on ${format(new Date(), 'MMMM dd, yyyy HH:mm')}`, 105, footerY + 15, { align: 'center' });

  return doc;
};

export const downloadBillPDF = (bill: Bill, subscription: Subscription) => {
  const doc = generateBillPDF(bill, subscription);
  const fileName = `invoice-${subscription.full_name.replace(/\s+/g, '-')}-${bill.billing_month}.pdf`;
  doc.save(fileName);
};

export const generateBulkBillsPDF = (bills: Array<{ bill: Bill; subscription: Subscription }>) => {
  const doc = new jsPDF();

  bills.forEach((item, index) => {
    if (index > 0) {
      doc.addPage();
    }

    const tempDoc = generateBillPDF(item.bill, item.subscription);
    const pageCount = tempDoc.getNumberOfPages();

    for (let i = 1; i <= pageCount; i++) {
      if (i > 1) {
        doc.addPage();
      }
      doc.setPage(index + i);
    }
  });

  const fileName = `bulk-invoices-${format(new Date(), 'yyyy-MM-dd')}.pdf`;
  doc.save(fileName);
};
