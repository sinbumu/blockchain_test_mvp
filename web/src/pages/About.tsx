import React from 'react';
import { Info, ArrowRight, CheckCircle, FileText } from 'lucide-react';
import Card from '../components/Card';

const About: React.FC = () => {
  const steps = [
    {
      title: '대시보드 점검',
      description: 'Dashboard에서 포인트 잔액과 배포된 컨트랙트 주소를 확인하세요. 상단 Refresh로 즉시 갱신됩니다.',
      icon: <CheckCircle className="w-5 h-5 text-green-600" />,
    },
    {
      title: '포인트 → 토큰 교환',
      description: 'Exchange에서 Points → Token을 사용해 거버넌스 토큰을 발행합니다. 환율은 온체인(Governance) 값을 따릅니다.',
      icon: <ArrowRight className="w-5 h-5 text-blue-600" />,
    },
    {
      title: '거버넌스 제안 생성',
      description: 'Governance에서 환율 변경 제안을 생성합니다. 프론트가 delegate → mine → propose 순서를 자동 처리합니다.',
      icon: <FileText className="w-5 h-5 text-purple-600" />,
    },
    {
      title: '투표/큐/실행 진행',
      description: '투표 후 Succeeded 상태가 되면 Queue, 이후 Execute로 실제 파라미터에 반영됩니다. 각 단계는 자동 mine/대기와 토스트 안내가 포함됩니다.',
      icon: <CheckCircle className="w-5 h-5 text-green-600" />,
    },
  ];

  const features = [
    { title: '포인트 시스템', description: 'DB 기반 포인트 잔액/원장 관리. 대시보드에서 즉시 갱신.' },
    { title: '교환(온체인 환율 반영)', description: 'P2T/T2P 모두 RedeemVault.exchangeRate()를 사용해 일관되게 교환.' },
    { title: '거버넌스 플로우', description: '제안 → 투표 → 큐 → 실행. 상태 가드와 await 옵션으로 안정적인 시연.' },
    { title: '자동 블록/대기', description: '필요 시 mine 호출과 상태 폴링으로 revert를 최소화.' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-3">
        <Info className="w-8 h-8 text-blue-600" />
        <h1 className="text-3xl font-bold text-gray-900">About</h1>
      </div>

      {/* 개요 */}
      <Card title="시스템 개요">
        <div className="prose prose-gray max-w-none">
          <p className="text-gray-600 leading-relaxed">
            이 애플리케이션은 Web2 포인트와 온체인 거버넌스 토큰을 고정환율로 교환하고,
            거버넌스로 환율을 변경할 수 있는 데모입니다. 교환은 항상 온체인 환율을 기준으로 동작합니다.
          </p>
          <p className="text-gray-600 leading-relaxed mt-4">
            프론트는 React/Vite/TypeScript, 백엔드는 NestJS/TypeORM/PostgreSQL, 온체인은 OpenZeppelin Governor를 사용합니다.
            Docker Compose로 전체 스택을 기동하며, Ganache 로컬 체인을 사용합니다.
          </p>
        </div>
      </Card>

      {/* 시작하기 */}
      <Card title="시작하기">
        <div className="space-y-4">
          {steps.map((step, index) => (
            <div key={index} className="flex items-start space-x-4 p-4 bg-gray-50 rounded-lg">
              <div className="flex-shrink-0 mt-1">
                {step.icon}
              </div>
              <div>
                <h4 className="font-semibold text-gray-900">{index + 1}. {step.title}</h4>
                <p className="text-gray-600 mt-1">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* 주요 기능 */}
      <Card title="주요 기능">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {features.map((feature, index) => (
            <div key={index} className="space-y-2">
              <h4 className="font-semibold text-gray-900">{feature.title}</h4>
              <p className="text-gray-600 text-sm">{feature.description}</p>
            </div>
          ))}
        </div>
      </Card>

      {/* 기술 정보 */}
      <Card title="기술 정보">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">프론트/백엔드 스택</h4>
            <ul className="space-y-1 text-sm text-gray-600">
              <li>• React 18 + TypeScript + Vite + React Query + Tailwind</li>
              <li>• NestJS + TypeORM + PostgreSQL</li>
              <li>• Web3.js + OpenZeppelin Governor/Timelock</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 mb-3">API 설정</h4>
            <ul className="space-y-1 text-sm text-gray-600">
              <li>• Base URL: {import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}</li>
              <li>• 인증: X-User-Id 헤더(데모: demo@example.com 고정)</li>
              <li>• 포맷: JSON 요청/응답</li>
              <li>• 오류: 토스트/에러메시지로 즉시 안내</li>
            </ul>
          </div>
        </div>
      </Card>

      {/* 테스트 팁 */}
      <Card title="테스트 팁">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <Info className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div className="space-y-2">
              <h4 className="font-semibold text-yellow-800">원활한 시연을 위해</h4>
              <ul className="text-sm text-yellow-700 space-y-1">
                <li>• Dashboard 상단 Refresh로 포인트/토큰 잔액을 동시 갱신하세요.</li>
                <li>• Exchange 상단에서 현재 환율/지연값을 확인하고 교환하세요.</li>
                <li>• Governance는 버튼별로 자동 mine/대기 및 상태 가드가 적용됩니다.</li>
                <li>• 제안은 같은 값으로 중복 생성 시 서버가 400으로 안내합니다.</li>
              </ul>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default About;