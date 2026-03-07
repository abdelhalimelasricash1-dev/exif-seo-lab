'use client';

import { BeforeAfterField } from '@/types';

interface BeforeAfterTableProps {
  fields: BeforeAfterField[];
}

export default function BeforeAfterTable({ fields }: BeforeAfterTableProps) {
  if (fields.length === 0) {
    return null;
  }

  return (
    <div className="bg-card rounded-lg p-6 border border-gray-800">
      <h3 className="text-md font-semibold mb-4 text-white">Before / After Comparison</h3>
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-700">
              <th className="text-left py-2 px-3 text-gray-400 font-medium">Field</th>
              <th className="text-left py-2 px-3 text-gray-400 font-medium">Before</th>
              <th className="text-left py-2 px-3 text-gray-400 font-medium">After</th>
            </tr>
          </thead>
          <tbody>
            {fields.map((field, index) => (
              <tr key={index} className="border-b border-gray-800">
                <td className="py-2 px-3 text-gray-300 font-medium">{field.field}</td>
                <td className="py-2 px-3 text-gray-500">{field.before || '—'}</td>
                <td className="py-2 px-3 text-success">{field.after}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
