## TODO: define the convolutional neural network architecture

import torch
from torch.autograd import Variable
import torch.nn as nn
import torch.nn.functional as F
# can use the below import should you choose to initialize the weights of your Net
import torch.nn.init as I


class Net(nn.Module):

    def __init__(self):
        super().__init__()

        # ───────── feature extractor ─────────
        self.conv1 = nn.Conv2d(1, 32, 5)      # 224x224 -> 220x220
        self.pool  = nn.MaxPool2d(2, 2)       # 220x220 -> 110x110

        self.conv2 = nn.Conv2d(32, 64, 3)     # 110x110 -> 108x108
                                              # after pool: 54x54

        self.conv3 = nn.Conv2d(64, 128, 3)    # 54x54 -> 52x52
                                              # after pool: 26x26
        
        self.conv4 = nn.Conv2d(128, 256, 3)   # 26x26 -> 24x24
                                              # after pool: 12x12

        # ───────── classifier head ─────────
        # We'll calculate this dynamically to avoid size mismatches
        self._calculate_fc_input_size()
        
        self.fc1   = nn.Linear(self._fc_input_size, 512)
        self.drop1 = nn.Dropout(0.4)
        self.fc2   = nn.Linear(512, 256)
        self.drop2 = nn.Dropout(0.3)
        self.fc3   = nn.Linear(256, 136)            # 68 keypoints * 2 coordinates
        
        # Initialize weights
        self._initialize_weights()

    def _calculate_fc_input_size(self):
        # Create a dummy input to calculate the size after conv layers
        with torch.no_grad():
            dummy_input = torch.zeros(1, 1, 224, 224)
            x = self.pool(F.relu(self.conv1(dummy_input)))
            x = self.pool(F.relu(self.conv2(x)))
            x = self.pool(F.relu(self.conv3(x)))
            x = self.pool(F.relu(self.conv4(x)))
            self._fc_input_size = x.view(1, -1).size(1)
            print(f"Calculated FC input size: {self._fc_input_size}")

    def _initialize_weights(self):
        for m in self.modules():
            if isinstance(m, nn.Conv2d):
                nn.init.xavier_uniform_(m.weight)
                if m.bias is not None:
                    nn.init.constant_(m.bias, 0)
            elif isinstance(m, nn.Linear):
                nn.init.xavier_uniform_(m.weight)
                nn.init.constant_(m.bias, 0)

    def forward(self, x):
        # conv-relu-pool stack
        x = self.pool(F.relu(self.conv1(x)))   # 224 -> 110
        x = self.pool(F.relu(self.conv2(x)))   # 110 -> 54
        x = self.pool(F.relu(self.conv3(x)))   # 54 -> 26  
        x = self.pool(F.relu(self.conv4(x)))   # 26 -> 12
        
        # flatten for dense layers
        x = x.view(x.size(0), -1)
        x = self.drop1(F.relu(self.fc1(x)))
        x = self.drop2(F.relu(self.fc2(x)))
        return self.fc3(x)

    