import React from 'react';

interface JsonDisplayProps {
  data: any;
  title?: string;
}

const JsonDisplay: React.FC<JsonDisplayProps> = ({ data, title }) => {
  return (
    <div className="mt-4">
      {title && (
        <h4 className="text-sm font-medium text-gray-700 mb-2">{title}</h4>
      )}
      <pre className="bg-gray-100 rounded-md p-3 text-sm overflow-x-auto">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
};

export default JsonDisplay;